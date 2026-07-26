import path from 'path';
import fs from 'fs';
import { videoRepository } from '../repositories/videoRepository';
import { cameraRepository } from '../repositories/cameraRepository';
import { detectionRepository } from '../repositories/detectionRepository';
import { UploadVideoDto, DeleteVideoParamDto } from '../dtos/video.dto';
import { uploadFile } from './s3Service';
import { extractVideoFrames, extractVideoThumbnail } from './ffmpegService';
import { analyzeFrameFiles } from './geminiService';
import { embeddingService } from './embeddingService';
import { eventEngine } from './eventEngine';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { redisService } from './redisService';
import { videoProcessingQueue } from '../queues/queueManager';
import { cacheHelper } from '../utils/cacheHelper';
import { socketManager } from '../socket/socketManager';

export class VideoService {
  async getVideos() {
    return videoRepository.findAllSortedByLatest();
  }

  async deleteVideo(dto: DeleteVideoParamDto) {
    const video = await videoRepository.findById(dto.id);
    if (!video) {
      throw new AppError('Video record not found.', 404);
    }

    await videoRepository.deleteById(dto.id);
    await detectionRepository.deleteManyByVideoId(dto.id);

    // Automatic cache invalidation on data deletion
    await cacheHelper.invalidatePattern('cache:*');

    return { message: 'Video and incident tags deleted successfully.' };
  }

  async uploadVideo(file: Express.Multer.File | undefined, dto: UploadVideoDto) {
    if (!file) {
      throw new AppError('No video file uploaded.', 400);
    }

    const { cameraName, cameraId, ipAddress, latitude, longitude, recordingStartTime } = dto;
    const tempFilePath = file.path;
    const originalName = file.originalname;

    let camera = await cameraRepository.findByCameraId(cameraId);
    if (!camera) {
      await cameraRepository.create({
        cameraId,
        sourceName: cameraName,
        ipAddress,
        location: {
          lat: latitude,
          lng: longitude,
        },
      });
    }

    const newVideo = await videoRepository.create({
      title: `${cameraName} - ${originalName}`,
      fileUrl: '',
      thumbnailUrl: '',
      cameraId,
      ipAddress,
      latitude,
      longitude,
      recordingStartTime,
      status: 'pending',
    });

    // Automatic cache invalidation on new video upload
    await cacheHelper.invalidatePattern('cache:*');

    const payload = {
      videoId: newVideo._id.toString(),
      tempFilePath,
      originalName,
      cameraName,
      cameraId,
    };

    // Emit initial queue waiting event via Socket.IO
    socketManager.broadcast('video_progress', {
      videoId: newVideo._id.toString(),
      stage: 'waiting',
      progress: 5,
      message: 'Video upload received. Queued for AI processing.',
    });

    // If Redis is online, delegate to BullMQ Queue & Workers
    if (redisService.isReady()) {
      try {
        await videoProcessingQueue.add('process-video-job', payload, {
          jobId: `video-job-${newVideo._id}`,
        });
        logger.info({ videoId: newVideo._id }, 'Video processing job successfully enqueued to BullMQ.');
      } catch (queueErr: unknown) {
        logger.warn({ videoId: newVideo._id }, 'Failed to enqueue to BullMQ. Executing in-memory pipeline fallback.');
        this.processVideoBackground(payload.videoId, payload.tempFilePath, payload.originalName, payload.cameraName, payload.cameraId);
      }
    } else {
      // Redis is offline fallback: execute in-memory asynchronously
      logger.info({ videoId: newVideo._id }, 'Redis offline: executing in-memory pipeline fallback.');
      this.processVideoBackground(payload.videoId, payload.tempFilePath, payload.originalName, payload.cameraName, payload.cameraId);
    }

    return newVideo;
  }

  private async processVideoBackground(
    videoId: string,
    tempFilePath: string,
    originalName: string,
    cameraName: string,
    cameraId: string
  ): Promise<void> {
    let videoRecord = await videoRepository.findById(videoId);
    if (!videoRecord) return;

    try {
      // Stage 1: Upload Video
      videoRecord.status = 'uploading';
      await videoRepository.save(videoRecord);

      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'uploading',
        progress: 15,
        message: 'Uploading video binary stream',
      });

      const fileExtension = path.extname(originalName);
      const videoKey = `videos/${videoId}${fileExtension}`;
      const videoUrl = await uploadFile(tempFilePath, videoKey);

      videoRecord.fileUrl = videoUrl;
      await videoRepository.save(videoRecord);

      // Stage 2: Frame Extraction
      videoRecord.status = 'extracting';
      await videoRepository.save(videoRecord);

      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'extracting',
        progress: 45,
        message: 'Extracting keyframes with FFmpeg',
      });

      const outputDir = path.join(__dirname, '..', '..', 'uploads', 'temp', videoId);
      const extractedFrames = await extractVideoFrames(tempFilePath, outputDir, 3);

      const tempThumbPath = path.join(outputDir, 'thumbnail.jpg');
      await extractVideoThumbnail(tempFilePath, tempThumbPath);

      const thumbKey = `thumbnails/${videoId}.jpg`;
      const thumbnailUrl = await uploadFile(tempThumbPath, thumbKey);

      videoRecord.thumbnailUrl = thumbnailUrl;
      await videoRepository.save(videoRecord);

      // Stage 3: AI Analysis
      videoRecord.status = 'analyzing';
      await videoRepository.save(videoRecord);

      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'analyzing',
        progress: 80,
        message: 'Running Gemini Vision AI scene analysis',
      });

      const sceneDetections = await analyzeFrameFiles(extractedFrames, videoRecord.title, cameraName);

      // Stage 4: Vector Embedding Generation with Deep Scene Metadata
      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'analyzing',
        progress: 90,
        message: 'Generating 768-dim vector embeddings for scene index',
      });

      const detectionTexts = sceneDetections.map(
        (det) => `${det.sceneSummary || det.description} Behaviour: ${det.behaviour || 'walking'}. Movement: ${det.movement || 'stationary'}. Objects: ${(det.objects || []).join(', ')}. Vehicles: ${(det.vehicles || []).join(', ')}. Activities: ${(det.activities || []).join(', ')}. Risk: ${det.riskLevel || 'low'}. Clothing: ${det.clothing.shirt_color} ${det.clothing.shirt_type}, ${det.clothing.pants_color} ${det.clothing.pants_type}. Tags: ${det.tags.join(', ')}`
      );
      const embeddingsList = await embeddingService.generateBatchEmbeddings(detectionTexts);

      // Stage 5: Index & Save Detections & Vector Embeddings
      const uploadDetections = [];
      for (let i = 0; i < sceneDetections.length; i++) {
        const det = sceneDetections[i];
        const embedding = embeddingsList[i] || [];
        const frameKey = `frames/${videoId}-time-${det.timestamp}s.jpg`;
        const localFramePath = extractedFrames.find((f) => f.timestamp === det.timestamp)?.filePath;

        let frameUrl = thumbnailUrl;
        if (localFramePath && fs.existsSync(localFramePath)) {
          frameUrl = await uploadFile(localFramePath, frameKey);
        }

        const absoluteTime = new Date(videoRecord.recordingStartTime.getTime() + det.timestamp * 1000)
          .toISOString()
          .slice(11, 19);

        uploadDetections.push({
          videoId: videoRecord._id,
          cameraName,
          cameraId,
          timestamp: det.timestamp,
          formattedTime: absoluteTime,
          confidence: det.confidence,
          location: {
            lat: videoRecord.latitude,
            lng: videoRecord.longitude,
          },
          clothing: det.clothing,
          accessories: det.accessories,
          gender_estimate: det.gender_estimate,
          description: det.description,
          tags: det.tags,
          frameUrl,
          embedding,
          peopleCount: det.peopleCount,
          objects: det.objects,
          vehicles: det.vehicles,
          crowdSize: det.crowdSize,
          behaviour: det.behaviour,
          movement: det.movement,
          interactions: det.interactions,
          activities: det.activities,
          riskLevel: det.riskLevel,
          sceneSummary: det.sceneSummary,
        });
      }

      if (uploadDetections.length > 0) {
        const createdDocs = await detectionRepository.insertMany(uploadDetections);

        const embeddingRecords = createdDocs.map((doc: any, idx: number) => ({
          detectionId: doc._id.toString(),
          videoId: videoRecord._id.toString(),
          cameraId,
          text: detectionTexts[idx],
          embedding: embeddingsList[idx],
          metadata: {
            confidence: doc.confidence,
            timestamp: doc.timestamp,
            riskLevel: doc.riskLevel,
          },
        }));

        await embeddingService.storeEmbeddings(embeddingRecords);

        // Evaluate Surveillance Events & Anomaly Rules
        await eventEngine.evaluateAndDispatchEvents(createdDocs, videoRecord._id.toString(), cameraId);
      }

      videoRecord.status = 'completed';
      await videoRepository.save(videoRecord);

      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'completed',
        progress: 100,
        message: 'Video ingestion & AI scene indexing complete',
        thumbnailUrl,
      });

      socketManager.broadcast('video_completed', {
        videoId,
        totalDetections: uploadDetections.length,
        thumbnailUrl,
      });

      // Invalidate caches when pipeline finishes indexing new detections
      await cacheHelper.invalidatePattern('cache:*');

      this.cleanLocalTemp(tempFilePath, outputDir);
    } catch (err: any) {
      logger.error({ err, videoId }, `Background ingestion pipeline failed for video ${videoId}`);
      videoRecord.status = 'failed';
      videoRecord.errorMessage = err.message || 'Pipeline process error';
      await videoRepository.save(videoRecord);

      socketManager.broadcast('video_progress', {
        videoId,
        stage: 'failed',
        progress: 0,
        message: err.message || 'Processing failed',
      });

      socketManager.broadcast('video_failed', {
        videoId,
        error: err.message || 'Processing failed',
      });

      try {
        if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      } catch (_) {}
    }
  }

  private cleanLocalTemp(tempFilePath: string, frameFolder: string): void {
    try {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      if (fs.existsSync(frameFolder)) fs.rmSync(frameFolder, { recursive: true, force: true });
    } catch (err) {
      logger.error({ err }, 'Temporary directory cleanup failed');
    }
  }
}

export const videoService = new VideoService();

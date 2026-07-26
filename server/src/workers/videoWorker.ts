import { Worker, Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { queueConnectionOptions, deadLetterQueue } from '../queues/queueManager';
import { videoRepository } from '../repositories/videoRepository';
import { detectionRepository } from '../repositories/detectionRepository';
import { cameraRepository } from '../repositories/cameraRepository';
import { uploadFile } from '../services/s3Service';
import { extractVideoFrames, extractVideoThumbnail } from '../services/ffmpegService';
import { analyzeFrameFiles } from '../services/geminiService';
import { embeddingService } from '../services/embeddingService';
import { eventEngine } from '../services/eventEngine';
import { logger } from '../utils/logger';
import { socketManager } from '../socket/socketManager';
import { alertService } from '../services/alertService';

export interface VideoJobPayload {
  videoId: string;
  tempFilePath: string;
  originalName: string;
  cameraName: string;
  cameraId: string;
}

export const videoWorker = new Worker<VideoJobPayload>(
  'video-processing',
  async (job: Job<VideoJobPayload>) => {
    const { videoId, tempFilePath, originalName, cameraName, cameraId } = job.data;
    logger.info({ jobId: job.id, videoId }, `Starting BullMQ worker execution for video ${videoId}`);

    let videoRecord = await videoRepository.findById(videoId);
    if (!videoRecord) {
      throw new Error(`Video record ${videoId} not found in database.`);
    }

    // Stage 1: Upload Video File (Progress 15%)
    await job.updateProgress(15);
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

    // Stage 2: Keyframe Extraction (Progress 45%)
    await job.updateProgress(45);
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

    // Stage 3: Thumbnail Generation (Progress 65%)
    await job.updateProgress(65);
    socketManager.broadcast('video_progress', {
      videoId,
      stage: 'thumbnail',
      progress: 65,
      message: 'Rendering video thumbnail',
    });

    const tempThumbPath = path.join(outputDir, 'thumbnail.jpg');
    await extractVideoThumbnail(tempFilePath, tempThumbPath);

    const thumbKey = `thumbnails/${videoId}.jpg`;
    const thumbnailUrl = await uploadFile(tempThumbPath, thumbKey);

    videoRecord.thumbnailUrl = thumbnailUrl;
    await videoRepository.save(videoRecord);

    // Stage 4: Gemini Vision AI Analysis (Progress 80%)
    await job.updateProgress(80);
    videoRecord.status = 'analyzing';
    await videoRepository.save(videoRecord);

    socketManager.broadcast('video_progress', {
      videoId,
      stage: 'analyzing',
      progress: 80,
      message: 'Running Gemini Vision AI scene analysis',
    });

    const sceneDetections = await analyzeFrameFiles(extractedFrames, videoRecord.title, cameraName);

    // Stage 5: Vector Embedding Generation with Deep Scene Metadata (Progress 90%)
    await job.updateProgress(90);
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

    // Stage 6: Save Detections & Vector Embeddings (Progress 95%)
    await job.updateProgress(95);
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

      // Store in vector embedding database collection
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

      createdDocs.forEach((doc: any) => {
        socketManager.broadcast('detection_created', {
          id: doc._id.toString(),
          videoId: doc.videoId ? doc.videoId.toString() : videoId,
          cameraName: doc.cameraName,
          cameraId: doc.cameraId,
          timestamp: doc.timestamp,
          formattedTime: doc.formattedTime,
          confidence: doc.confidence,
          location: doc.location,
          clothing: doc.clothing,
          accessories: doc.accessories || [],
          gender_estimate: doc.gender_estimate,
          description: doc.description,
          tags: doc.tags || [],
          frameUrl: doc.frameUrl,
          createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
        });
      });
    }

    // Stage 7: Completion (Progress 100%)
    videoRecord.status = 'completed';
    await videoRepository.save(videoRecord);
    await job.updateProgress(100);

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

    // Dispatch Informational Alert
    alertService.sendInfoAlert(
      `STREAM INGESTION COMPLETE (${cameraName})`,
      `Stream file indexed successfully with ${uploadDetections.length} security tags & event evaluations.`,
      {
        cameraId,
        metadata: { videoId, totalDetections: uploadDetections.length },
      }
    );

    // Broadcast updated dashboard counts
    try {
      const [totalVideos, totalDetections, activeCameras, pendingProcessing] = await Promise.all([
        videoRepository.countAll(),
        detectionRepository.countAll(),
        cameraRepository.countAll(),
        videoRepository.countPendingProcessing(),
      ]);

      socketManager.broadcast('dashboard_metrics_updated', {
        totalVideos,
        totalDetections,
        activeCameras,
        pendingProcessing,
      });
    } catch (_) {}

    // Cleanup temp directory
    try {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      if (fs.existsSync(outputDir)) fs.rmSync(outputDir, { recursive: true, force: true });
    } catch (_) {}

    return { videoId, status: 'completed', totalDetections: uploadDetections.length };
  },
  {
    connection: queueConnectionOptions,
    concurrency: 2,
  }
);

// Worker Event Listeners
videoWorker.on('completed', (job: Job) => {
  logger.info({ jobId: job.id }, `BullMQ Job ${job.id} completed successfully.`);
});

videoWorker.on('progress', (job: Job, progress: any) => {
  logger.info({ jobId: job.id, progress }, `BullMQ Job ${job.id} progress updated: ${progress}%`);
});

videoWorker.on('failed', async (job: Job | undefined, err: Error) => {
  if (!job) return;

  const videoId = job.data.videoId;
  logger.error({ jobId: job.id, err: err.message }, `BullMQ Job ${job.id} failed after ${job.attemptsMade} attempts.`);

  // Mark video status as failed in DB
  try {
    const videoRecord = await videoRepository.findById(videoId);
    if (videoRecord) {
      videoRecord.status = 'failed';
      videoRecord.errorMessage = err.message || 'Worker processing failure';
      await videoRepository.save(videoRecord);
    }
  } catch (_) {}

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

  // Dispatch Warning Alert
  alertService.sendWarningAlert(
    `PIPELINE PROCESSING FAILURE`,
    `Video processing failed for stream ${videoId}: ${err.message}`,
    {
      metadata: { videoId, error: err.message },
    }
  );

  // If max attempts exhausted, move job to Dead-Letter Queue (DLQ)
  if (job.attemptsMade >= (job.opts.attempts || 3)) {
    logger.warn({ jobId: job.id }, `Job ${job.id} exceeded max retries. Moving to Dead-Letter Queue.`);
    try {
      await deadLetterQueue.add('dead-letter-job', {
        originalJobId: job.id,
        payload: job.data,
        failedReason: err.message,
        failedAt: new Date(),
      });
    } catch (dlqErr: any) {
      logger.error({ dlqErr: dlqErr.message }, 'Failed to enqueue job to Dead-Letter Queue');
    }
  }
});

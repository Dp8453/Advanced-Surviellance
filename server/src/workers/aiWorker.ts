import { Worker, Job } from 'bullmq';
import fs from 'fs';
import { queueConnectionOptions } from '../queues/queueManager';
import { analyzeFrameFiles } from '../services/geminiService';
import { uploadFile } from '../services/s3Service';
import { detectionRepository } from '../repositories/detectionRepository';
import { videoRepository } from '../repositories/videoRepository';
import { logger } from '../utils/logger';
import { ExtractedFrameFile } from '../interfaces/services.interface';

export interface AIAnalysisJobPayload {
  videoId: string;
  videoTitle: string;
  cameraName: string;
  cameraId: string;
  extractedFrames: ExtractedFrameFile[];
}

export const aiWorker = new Worker<AIAnalysisJobPayload>(
  'ai-analysis',
  async (job: Job<AIAnalysisJobPayload>) => {
    const { videoId, videoTitle, cameraName, cameraId, extractedFrames } = job.data;
    logger.info({ jobId: job.id, videoId }, `[AIWorker] Analyzing ${extractedFrames.length} frames with Gemini Vision AI for video ${videoId}`);

    const videoRecord = await videoRepository.findById(videoId);
    if (!videoRecord) {
      throw new Error(`Video record ${videoId} not found in database.`);
    }

    videoRecord.status = 'analyzing';
    await videoRepository.save(videoRecord);

    const sceneDetections = await analyzeFrameFiles(extractedFrames, videoTitle, cameraName);

    const uploadDetections = [];
    for (const det of sceneDetections) {
      const frameKey = `frames/${videoId}-time-${det.timestamp}s.jpg`;
      const localFramePath = extractedFrames.find((f) => f.timestamp === det.timestamp)?.filePath;

      let frameUrl = videoRecord.thumbnailUrl || '';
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
      });
    }

    if (uploadDetections.length > 0) {
      await detectionRepository.insertMany(uploadDetections);
    }

    return { videoId, detectionsCount: uploadDetections.length };
  },
  {
    connection: queueConnectionOptions,
    concurrency: 2,
  }
);

aiWorker.on('completed', (job: Job) => {
  logger.info({ jobId: job.id }, `[AIWorker] Job ${job.id} completed.`);
});

aiWorker.on('failed', (job: Job | undefined, err: Error) => {
  if (job) {
    logger.error({ jobId: job.id, err: err.message }, `[AIWorker] Job ${job.id} failed.`);
  }
});

import { Worker, Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { queueConnectionOptions } from '../queues/queueManager';
import { extractVideoThumbnail } from '../services/ffmpegService';
import { uploadFile } from '../services/s3Service';
import { videoRepository } from '../repositories/videoRepository';
import { logger } from '../utils/logger';

export interface ThumbnailJobPayload {
  videoId: string;
  tempFilePath: string;
}

export const thumbnailWorker = new Worker<ThumbnailJobPayload>(
  'thumbnail-generation',
  async (job: Job<ThumbnailJobPayload>) => {
    const { videoId, tempFilePath } = job.data;
    logger.info({ jobId: job.id, videoId }, `[ThumbnailWorker] Generating thumbnail for video ${videoId}`);

    const outputDir = path.join(__dirname, '..', '..', 'uploads', 'temp', videoId);
    const tempThumbPath = path.join(outputDir, 'thumbnail.jpg');

    await extractVideoThumbnail(tempFilePath, tempThumbPath);

    const thumbKey = `thumbnails/${videoId}.jpg`;
    const thumbnailUrl = await uploadFile(tempThumbPath, thumbKey);

    const videoRecord = await videoRepository.findById(videoId);
    if (videoRecord) {
      videoRecord.thumbnailUrl = thumbnailUrl;
      await videoRepository.save(videoRecord);
    }

    return { videoId, thumbnailUrl };
  },
  {
    connection: queueConnectionOptions,
    concurrency: 4,
  }
);

thumbnailWorker.on('completed', (job: Job) => {
  logger.info({ jobId: job.id }, `[ThumbnailWorker] Job ${job.id} completed.`);
});

thumbnailWorker.on('failed', (job: Job | undefined, err: Error) => {
  if (job) {
    logger.error({ jobId: job.id, err: err.message }, `[ThumbnailWorker] Job ${job.id} failed.`);
  }
});

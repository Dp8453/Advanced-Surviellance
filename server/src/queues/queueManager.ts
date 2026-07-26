import { Queue, QueueOptions } from 'bullmq';
import { redisConfig } from '../config/redis.config';
import { logger } from '../utils/logger';

// Shared Redis connection configuration for BullMQ
export const queueConnectionOptions = {
  host: redisConfig.host,
  port: redisConfig.port,
  password: redisConfig.password,
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

const defaultQueueOptions: QueueOptions = {
  connection: queueConnectionOptions,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, // 5 seconds exponential backoff
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 500, // Keep last 500 failed jobs for Dead-Letter inspection
  },
};

// 1. Video Processing Queue
export const videoProcessingQueue = new Queue('video-processing', defaultQueueOptions);

// 2. Frame Extraction Queue
export const frameExtractionQueue = new Queue('frame-extraction', defaultQueueOptions);

// 3. AI Analysis Queue
export const aiAnalysisQueue = new Queue('ai-analysis', defaultQueueOptions);

// 4. Thumbnail Generation Queue
export const thumbnailGenerationQueue = new Queue('thumbnail-generation', defaultQueueOptions);

// 5. Cleanup Queue
export const cleanupQueue = new Queue('cleanup', defaultQueueOptions);

// 6. Dead-Letter Queue (DLQ for failed job analysis)
export const deadLetterQueue = new Queue('dead-letter', defaultQueueOptions);

logger.info('BullMQ queues initialized: video-processing, frame-extraction, ai-analysis, thumbnail-generation, cleanup, dead-letter');

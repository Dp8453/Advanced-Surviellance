import { Worker, Job } from 'bullmq';
import fs from 'fs';
import { queueConnectionOptions } from '../queues/queueManager';
import { logger } from '../utils/logger';

export interface CleanupJobPayload {
  tempFilePath: string;
  outputDir?: string;
}

export const cleanupWorker = new Worker<CleanupJobPayload>(
  'cleanup',
  async (job: Job<CleanupJobPayload>) => {
    const { tempFilePath, outputDir } = job.data;
    logger.info({ jobId: job.id, tempFilePath }, `[CleanupWorker] Cleaning temporary ingestion artifacts`);

    try {
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      if (outputDir && fs.existsSync(outputDir)) {
        fs.rmSync(outputDir, { recursive: true, force: true });
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.warn({ err: errorMessage }, '[CleanupWorker] Directory cleanup encountered non-fatal error');
    }

    return { cleaned: true };
  },
  {
    connection: queueConnectionOptions,
    concurrency: 5,
  }
);

cleanupWorker.on('completed', (job: Job) => {
  logger.info({ jobId: job.id }, `[CleanupWorker] Job ${job.id} completed.`);
});

cleanupWorker.on('failed', (job: Job | undefined, err: Error) => {
  if (job) {
    logger.error({ jobId: job.id, err: err.message }, `[CleanupWorker] Job ${job.id} failed.`);
  }
});

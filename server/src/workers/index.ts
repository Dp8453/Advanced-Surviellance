import { connectDB } from '../config/db';
import { logger } from '../utils/logger';
import { redisService } from '../services/redisService';
import { videoWorker } from './videoWorker';
import { aiWorker } from './aiWorker';
import { thumbnailWorker } from './thumbnailWorker';
import { cleanupWorker } from './cleanupWorker';

async function startWorkerProcess() {
  logger.info('Initializing dedicated Background Worker Process...');

  // Connect to MongoDB
  await connectDB();

  logger.info('Standalone Worker Process active with listeners:');
  logger.info(' - VideoWorker (video-processing queue)');
  logger.info(' - AIWorker (ai-analysis queue)');
  logger.info(' - ThumbnailWorker (thumbnail-generation queue)');
  logger.info(' - CleanupWorker (cleanup queue)');

  const gracefulShutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down worker process...`);
    try {
      await videoWorker.close();
      await aiWorker.close();
      await thumbnailWorker.close();
      await cleanupWorker.close();
      logger.info('All BullMQ workers shut down cleanly.');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error({ err: errorMessage }, 'Error during worker shutdown');
    }
    await redisService.disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

startWorkerProcess();

import { Router, Request, Response, NextFunction } from 'express';
import { protect, authorize } from '../middleware/auth';
import { setupBullBoard } from '../config/bullBoard';
import { redisService } from '../services/redisService';
import {
  videoProcessingQueue,
  frameExtractionQueue,
  aiAnalysisQueue,
  thumbnailGenerationQueue,
  cleanupQueue,
  deadLetterQueue,
} from '../queues/queueManager';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// 1. Queue Monitoring Metrics API (Protected: admin only)
router.get(
  '/queues/metrics',
  protect,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const redisHealth = await redisService.healthCheck();

    const [videoCounts, frameCounts, aiCounts, thumbCounts, cleanupCounts, dlqCounts] = await Promise.all([
      videoProcessingQueue.getJobCounts(),
      frameExtractionQueue.getJobCounts(),
      aiAnalysisQueue.getJobCounts(),
      thumbnailGenerationQueue.getJobCounts(),
      cleanupQueue.getJobCounts(),
      deadLetterQueue.getJobCounts(),
    ]);

    const metrics = {
      redis: redisHealth,
      workerHealth: {
        status: redisService.isReady() ? 'active' : 'offline',
        activeWorkersCount: 4, // videoWorker, aiWorker, thumbnailWorker, cleanupWorker
      },
      queues: {
        'video-processing': videoCounts,
        'frame-extraction': frameCounts,
        'ai-analysis': aiCounts,
        'thumbnail-generation': thumbCounts,
        cleanup: cleanupCounts,
        'dead-letter': dlqCounts,
      },
      timestamp: new Date(),
    };

    ApiResponse.success(res, metrics, 'Queue and infrastructure metrics compiled successfully', 200);
  })
);

// 2. Bull Board Dashboard UI Router (Protected: admin only)
const bullBoardRouter = setupBullBoard();
router.use('/queues', protect, authorize('admin'), bullBoardRouter);

export default router;

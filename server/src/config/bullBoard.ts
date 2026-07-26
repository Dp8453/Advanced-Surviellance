import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import {
  videoProcessingQueue,
  frameExtractionQueue,
  aiAnalysisQueue,
  thumbnailGenerationQueue,
  cleanupQueue,
  deadLetterQueue,
} from '../queues/queueManager';

export function setupBullBoard() {
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/api/admin/queues');

  createBullBoard({
    queues: [
      new BullMQAdapter(videoProcessingQueue),
      new BullMQAdapter(frameExtractionQueue),
      new BullMQAdapter(aiAnalysisQueue),
      new BullMQAdapter(thumbnailGenerationQueue),
      new BullMQAdapter(cleanupQueue),
      new BullMQAdapter(deadLetterQueue),
    ],
    serverAdapter,
  });

  return serverAdapter.getRouter();
}

import { videoRepository } from '../repositories/videoRepository';
import { detectionRepository } from '../repositories/detectionRepository';
import { cameraRepository } from '../repositories/cameraRepository';
import { DashboardStatsDto, StatusCountsDto } from '../dtos/analytics.dto';
import { geminiConfig } from '../config/gemini.config';
import { awsConfig } from '../config/aws.config';
import { mapsConfig } from '../config/maps.config';
import { cacheHelper } from '../utils/cacheHelper';
import { aiQuotaTracker } from '../utils/aiQuotaTracker';

export class AnalyticsService {
  async getDashboardStats(): Promise<DashboardStatsDto & { aiTelemetry: any }> {
    const cacheKey = 'cache:dashboard:stats';

    const baseStats = await cacheHelper.getOrSet(cacheKey, 60, async () => {
      const totalVideos = await videoRepository.countAll();
      const totalDetections = await detectionRepository.countAll();
      const activeCameras = await cameraRepository.countAll();
      const pendingProcessing = await videoRepository.countPendingProcessing();

      const statusCounts = await videoRepository.aggregateStatusCounts();
      const statusObj: StatusCountsDto = {
        pending: 0,
        uploading: 0,
        extracting: 0,
        analyzing: 0,
        completed: 0,
        failed: 0,
      };

      statusCounts.forEach((item: any) => {
        if (item._id in statusObj) {
          (statusObj as any)[item._id] = item.count;
        }
      });

      return {
        totalVideos,
        totalDetections,
        activeCameras,
        pendingProcessing,
        statusObj,
        systemConfig: {
          geminiConfigured: geminiConfig.isConfigured,
          s3Configured: awsConfig.isConfigured,
          mapsConfigured: mapsConfig.isConfigured,
        },
      };
    });

    return {
      ...baseStats,
      aiTelemetry: aiQuotaTracker.getStats(),
    };
  }
}

export const analyticsService = new AnalyticsService();

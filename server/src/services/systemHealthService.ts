import { socketManager } from '../socket/socketManager';
import { redisService } from './redisService';
import { videoProcessingQueue } from '../queues/queueManager';
import { cameraRepository } from '../repositories/cameraRepository';
import { SystemHealthEvent } from '../types/socket.type';
import { logger } from '../utils/logger';

export class SystemHealthService {
  private timer: NodeJS.Timeout | null = null;
  private startTime: number = Date.now();

  public startHealthBroadcastTicker(intervalMs: number = 5000): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.compileAndBroadcastHealth().catch((err) => {
        logger.error({ err: err.message }, 'Failed to compile system health telemetry');
      });
    }, intervalMs);
    logger.info(`SystemHealthService ticker started (Broadcasting every ${intervalMs}ms)`);
  }

  public stopHealthBroadcastTicker(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async compileAndBroadcastHealth(): Promise<SystemHealthEvent> {
    const onlineUsers = socketManager.getConnectedUsersCount();
    const connectedOperators = socketManager.getOperatorsCount();
    const activeSockets = socketManager.getConnectedSocketsCount();

    // Redis Health
    let isRedisConnected = false;
    let redisLatencyMs = 0;
    try {
      const startTime = Date.now();
      const redisStatus = await redisService.healthCheck();
      redisLatencyMs = Date.now() - startTime;
      isRedisConnected = redisStatus.status === 'online';
    } catch (_) {
      isRedisConnected = false;
    }

    // BullMQ Job Counts
    let activeJobs = 0;
    let waitingJobs = 0;
    let completedJobs = 0;
    let failedJobs = 0;
    try {
      if (isRedisConnected) {
        const counts = await videoProcessingQueue.getJobCounts('active', 'waiting', 'completed', 'failed');
        activeJobs = counts.active || 0;
        waitingJobs = counts.waiting || 0;
        completedJobs = counts.completed || 0;
        failedJobs = counts.failed || 0;
      }
    } catch (_) {}

    // Camera Counts
    let totalCameras = 0;
    try {
      totalCameras = await cameraRepository.countAll();
    } catch (_) {}

    // Server Uptime & Memory
    const uptime = Math.floor((Date.now() - this.startTime) / 1000);
    const memoryUsage = process.memoryUsage();
    const memoryUsageMb = Math.round(memoryUsage.heapUsed / (1024 * 1024));

    const serverStatus: 'nominal' | 'degraded' | 'critical' =
      !isRedisConnected || failedJobs > 5 ? 'degraded' : 'nominal';

    const workerStatus: 'active' | 'degraded' | 'offline' =
      !isRedisConnected ? 'offline' : activeJobs > 0 ? 'active' : 'active';

    const healthPayload: SystemHealthEvent = {
      onlineUsers,
      connectedOperators,
      activeSockets,
      server: {
        status: serverStatus,
        uptime,
        memoryUsageMb,
      },
      redis: {
        isConnected: isRedisConnected,
        latencyMs: redisLatencyMs,
      },
      bullmq: {
        activeJobs,
        waitingJobs,
        completedJobs,
        failedJobs,
      },
      workers: {
        status: workerStatus,
        activeWorkers: isRedisConnected ? 2 : 0,
      },
      cameras: {
        total: totalCameras,
        active: totalCameras,
      },
      timestamp: new Date().toISOString(),
    };

    socketManager.broadcast('system_health_updated', healthPayload);
    return healthPayload;
  }
}

export const systemHealthService = new SystemHealthService();

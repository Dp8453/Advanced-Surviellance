import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analyticsService';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Returns dashboard telemetry and system metrics.
 */
export const getDashboardStats = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const stats = await analyticsService.getDashboardStats();
  ApiResponse.success(res, stats, 'Dashboard telemetry statistics retrieved successfully', 200);
});

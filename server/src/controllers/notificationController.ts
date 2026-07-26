import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { notificationService } from '../services/notificationService';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { AppError } from '../utils/AppError';

export const getNotifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?.id;
  const userRole = req.user?.role;

  if (!userId) {
    throw new AppError('Unauthorized', 401);
  }

  const notifications = await notificationService.getUserNotifications(userId, userRole);
  return ApiResponse.success(res, notifications, 'Notifications retrieved successfully');
});

export const markNotificationRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id as string;
  const result = await notificationService.markAsRead(id);
  return ApiResponse.success(res, result, 'Notification marked as read');
});

export const markAllNotificationsRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user?.id;
  const userRole = req.user?.role;

  if (!userId) {
    throw new AppError('Unauthorized', 401);
  }

  const result = await notificationService.markAllAsRead(userId, userRole);
  return ApiResponse.success(res, result, 'All notifications marked as read');
});

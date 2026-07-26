import { notificationRepository } from '../repositories/notificationRepository';
import { AlertPriority } from '../models/Notification';
import { AppError } from '../utils/AppError';

export class NotificationService {
  async getUserNotifications(userId: string, role?: string) {
    const docs = await notificationRepository.findForUser(userId, role);
    return docs.map((doc) => ({
      id: doc._id.toString(),
      type: doc.type,
      title: doc.title,
      message: doc.message,
      read: doc.read,
      createdAt: doc.createdAt.toISOString(),
      userId: doc.userId ? doc.userId.toString() : undefined,
      role: doc.role,
      cameraId: doc.cameraId,
      metadata: doc.metadata,
    }));
  }

  async markAsRead(id: string) {
    const updated = await notificationRepository.markAsRead(id);
    if (!updated) {
      throw new AppError('Notification not found', 404);
    }
    return {
      id: updated._id.toString(),
      read: updated.read,
    };
  }

  async markAllAsRead(userId: string, role?: string) {
    const modifiedCount = await notificationRepository.markAllAsReadForUser(userId, role);
    return { modifiedCount };
  }

  async createNotification(data: {
    userId?: string;
    role?: string;
    cameraId?: string;
    type: AlertPriority;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }) {
    const doc = await notificationRepository.create(data);
    return {
      id: doc._id.toString(),
      type: doc.type,
      title: doc.title,
      message: doc.message,
      read: doc.read,
      createdAt: doc.createdAt.toISOString(),
      userId: doc.userId ? doc.userId.toString() : undefined,
      role: doc.role,
      cameraId: doc.cameraId,
      metadata: doc.metadata,
    };
  }
}

export const notificationService = new NotificationService();

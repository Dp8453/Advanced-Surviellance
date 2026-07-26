import { NotificationModel, INotificationDocument, AlertPriority } from '../models/Notification';

export class NotificationRepository {
  async create(data: {
    userId?: string;
    role?: string;
    cameraId?: string;
    type: AlertPriority;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }): Promise<INotificationDocument> {
    return NotificationModel.create(data);
  }

  async findForUser(userId: string, userRole?: string, limit: number = 30): Promise<INotificationDocument[]> {
    const query: any = {
      $or: [
        { userId },
        ...(userRole ? [{ role: userRole }] : []),
        { userId: { $exists: false }, role: { $exists: false } }, // Global alerts
      ],
    };
    return NotificationModel.find(query).sort({ createdAt: -1 }).limit(limit).exec();
  }

  async markAsRead(id: string): Promise<INotificationDocument | null> {
    return NotificationModel.findByIdAndUpdate(id, { read: true }, { new: true }).exec();
  }

  async markAllAsReadForUser(userId: string, userRole?: string): Promise<number> {
    const query: any = {
      read: false,
      $or: [
        { userId },
        ...(userRole ? [{ role: userRole }] : []),
        { userId: { $exists: false }, role: { $exists: false } },
      ],
    };
    const res = await NotificationModel.updateMany(query, { read: true }).exec();
    return res.modifiedCount;
  }
}

export const notificationRepository = new NotificationRepository();

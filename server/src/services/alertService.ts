import { notificationService } from './notificationService';
import { alertManager } from '../socket/alertManager';
import { AlertPriority } from '../models/Notification';
import { NotificationEvent } from '../types/socket.type';

export class AlertService {
  async dispatchAlert(params: {
    type: AlertPriority;
    title: string;
    message: string;
    userId?: string;
    role?: string;
    cameraId?: string;
    metadata?: Record<string, any>;
  }): Promise<NotificationEvent> {
    const saved = await notificationService.createNotification(params);

    const event: NotificationEvent = {
      id: saved.id,
      type: saved.type,
      title: saved.title,
      message: saved.message,
      read: saved.read,
      createdAt: saved.createdAt,
      userId: saved.userId,
      role: saved.role,
      cameraId: saved.cameraId,
      metadata: saved.metadata,
    };

    alertManager.sendAlert(event);
    return event;
  }

  async sendCriticalAlert(title: string, message: string, details?: { userId?: string; role?: string; cameraId?: string; metadata?: Record<string, any> }) {
    return this.dispatchAlert({
      type: 'critical',
      title,
      message,
      ...details,
    });
  }

  async sendWarningAlert(title: string, message: string, details?: { userId?: string; role?: string; cameraId?: string; metadata?: Record<string, any> }) {
    return this.dispatchAlert({
      type: 'warning',
      title,
      message,
      ...details,
    });
  }

  async sendInfoAlert(title: string, message: string, details?: { userId?: string; role?: string; cameraId?: string; metadata?: Record<string, any> }) {
    return this.dispatchAlert({
      type: 'info',
      title,
      message,
      ...details,
    });
  }
}

export const alertService = new AlertService();

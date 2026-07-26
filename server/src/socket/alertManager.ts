import { socketManager } from './socketManager';
import { NotificationEvent } from '../types/socket.type';

export class AlertManager {
  sendAlert(event: NotificationEvent): void {
    if (event.userId) {
      socketManager.emitToUser(event.userId, 'notification_created', event);
    } else if (event.role) {
      socketManager.emitToRole(event.role, 'notification_created', event);
    } else if (event.cameraId) {
      socketManager.emitToRoom(`camera:${event.cameraId}`, 'notification_created', event);
    } else {
      socketManager.broadcast('notification_created', event);
    }
  }
}

export const alertManager = new AlertManager();

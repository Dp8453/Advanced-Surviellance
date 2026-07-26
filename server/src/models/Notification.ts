import mongoose, { Schema, Document } from 'mongoose';

export type AlertPriority = 'critical' | 'warning' | 'info';

export interface INotificationDocument extends Document {
  userId?: mongoose.Types.ObjectId;
  role?: string;
  cameraId?: string;
  type: AlertPriority;
  title: string;
  message: string;
  read: boolean;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    role: {
      type: String,
      enum: ['admin', 'operator', 'analyst', 'user'],
      index: true,
    },
    cameraId: {
      type: String,
      index: true,
    },
    type: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      required: true,
      default: 'info',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

export const NotificationModel = mongoose.model<INotificationDocument>('Notification', NotificationSchema);

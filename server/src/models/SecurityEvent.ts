import mongoose, { Schema, Document } from 'mongoose';

export type EventSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface ISecurityEventDocument extends Document {
  detectionId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  cameraId: string;
  cameraName: string;
  eventType:
    | 'abandoned_object'
    | 'running'
    | 'fighting'
    | 'crowd_gathering'
    | 'loitering'
    | 'restricted_entry'
    | 'wrong_direction'
    | 'vehicle_intrusion'
    | 'long_stay'
    | 'suspicious_behaviour';
  riskScore: number;
  severity: EventSeverity;
  priority: number;
  title: string;
  description: string;
  timestamp: number;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const SecurityEventSchema: Schema = new Schema(
  {
    detectionId: {
      type: Schema.Types.ObjectId,
      ref: 'Detection',
      required: true,
      index: true,
    },
    videoId: {
      type: Schema.Types.ObjectId,
      ref: 'Video',
      required: true,
      index: true,
    },
    cameraId: {
      type: String,
      required: true,
      index: true,
    },
    cameraName: {
      type: String,
      required: true,
    },
    eventType: {
      type: String,
      required: true,
      index: true,
    },
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
      index: true,
    },
    priority: {
      type: Number,
      default: 2,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Number,
      required: true,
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

export const SecurityEventModel = mongoose.model<ISecurityEventDocument>('SecurityEvent', SecurityEventSchema);

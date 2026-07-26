import { SecurityEventModel, ISecurityEventDocument } from '../models/SecurityEvent';

export class EventRepository {
  async create(data: {
    detectionId: string;
    videoId: string;
    cameraId: string;
    cameraName: string;
    eventType: string;
    riskScore: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    priority: number;
    title: string;
    description: string;
    timestamp: number;
    metadata?: Record<string, any>;
  }): Promise<ISecurityEventDocument> {
    return SecurityEventModel.create(data);
  }

  async insertMany(batch: Array<{
    detectionId: string;
    videoId: string;
    cameraId: string;
    cameraName: string;
    eventType: string;
    riskScore: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    priority: number;
    title: string;
    description: string;
    timestamp: number;
    metadata?: Record<string, any>;
  }>): Promise<ISecurityEventDocument[]> {
    return (SecurityEventModel.insertMany(batch) as unknown) as Promise<ISecurityEventDocument[]>;
  }

  async findByCameraId(cameraId: string): Promise<ISecurityEventDocument[]> {
    return SecurityEventModel.find({ cameraId }).sort({ createdAt: -1 }).exec();
  }

  async countAll(): Promise<number> {
    return SecurityEventModel.countDocuments().exec();
  }
}

export const eventRepository = new EventRepository();

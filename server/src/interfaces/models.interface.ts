import { Document, Types } from 'mongoose';
import { UserRole, VideoStatus, GenderEstimate } from '../types/common.type';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  refreshTokens?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUserDocument extends IUser, Document {}

export interface IVideo {
  title: string;
  fileUrl: string;
  thumbnailUrl: string;
  cameraId: string;
  ipAddress: string;
  latitude: number;
  longitude: number;
  duration?: number;
  recordingStartTime: Date;
  status: VideoStatus;
  errorMessage?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IVideoDocument extends IVideo, Document {}

export interface IClothing {
  shirt_type: string;
  shirt_color: string;
  pants_type: string;
  pants_color: string;
}

export interface ILocation {
  lat: number;
  lng: number;
}

export interface IDetection {
  videoId: Types.ObjectId | IVideoDocument;
  cameraName: string;
  cameraId: string;
  timestamp: number;
  formattedTime: string;
  confidence: number;
  location: ILocation;
  clothing: IClothing;
  accessories: string[];
  gender_estimate: GenderEstimate | string;
  description: string;
  tags: string[];
  frameUrl: string;
  embedding?: number[];
  
  // Phase 5C: Enhanced AI Perception & Deep Scene Metadata
  peopleCount?: number;
  objects?: string[];
  vehicles?: string[];
  crowdSize?: string;
  behaviour?: string;
  movement?: string;
  interactions?: string[];
  activities?: string[];
  riskLevel?: RiskLevel;
  sceneSummary?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export interface IDetectionDocument extends IDetection, Document {}

export interface ICamera {
  cameraId: string;
  sourceName: string;
  ipAddress: string;
  location: ILocation;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICameraDocument extends ICamera, Document {}

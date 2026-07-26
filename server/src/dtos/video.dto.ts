export interface UploadVideoDto {
  cameraName: string;
  cameraId: string;
  ipAddress: string;
  latitude: number;
  longitude: number;
  recordingStartTime: Date;
}

export interface DeleteVideoParamDto {
  id: string;
}

export interface VideoResponseDto {
  _id: string;
  title: string;
  fileUrl: string;
  thumbnailUrl: string;
  cameraId: string;
  ipAddress: string;
  latitude: number;
  longitude: number;
  duration?: number;
  recordingStartTime: Date;
  status: 'pending' | 'uploading' | 'extracting' | 'analyzing' | 'completed' | 'failed';
  errorMessage?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

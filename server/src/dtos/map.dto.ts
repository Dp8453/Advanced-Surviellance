import { LocationDto } from './search.dto';

export interface MapTrailQueryDto {
  query?: string;
}

export interface TrailPointDto {
  id: string;
  cameraId: string;
  cameraName: string;
  timestamp: number;
  formattedTime: string;
  location: LocationDto;
  frameUrl: string;
  description: string;
  videoTitle: string;
  videoUrl: string;
  absoluteTime: number;
}

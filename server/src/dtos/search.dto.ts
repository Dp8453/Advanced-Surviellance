export interface SearchQueryDto {
  query?: string;
}

export interface ClothingDto {
  shirt_type: string;
  shirt_color: string;
  pants_type: string;
  pants_color: string;
}

export interface LocationDto {
  lat: number;
  lng: number;
}

export interface DetectionResponseDto {
  id: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  timestamp: number;
  formattedTime: string;
  confidence: number;
  cameraName: string;
  cameraId: string;
  location: LocationDto;
  clothing: ClothingDto;
  accessories: string[];
  gender_estimate: string;
  description: string;
  tags: string[];
  frameUrl: string;
}

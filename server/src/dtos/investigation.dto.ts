export interface CreateInvestigationDto {
  title: string;
  description?: string;
  searchQuery?: string;
  bookmarkedDetectionIds?: string[];
  timeline?: Array<{
    detectionId: string;
    cameraName: string;
    cameraId: string;
    timestamp: number;
    formattedTime: string;
    confidence: number;
    frameUrl: string;
    description: string;
  }>;
}

export interface ToggleBookmarkDto {
  detectionId: string;
}

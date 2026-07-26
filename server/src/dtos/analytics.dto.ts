export interface StatusCountsDto {
  pending: number;
  uploading: number;
  extracting: number;
  analyzing: number;
  completed: number;
  failed: number;
}

export interface SystemConfigDto {
  geminiConfigured: boolean;
  s3Configured: boolean;
  mapsConfigured: boolean;
}

export interface DashboardStatsDto {
  totalVideos: number;
  totalDetections: number;
  activeCameras: number;
  pendingProcessing: number;
  statusObj: StatusCountsDto;
  systemConfig: SystemConfigDto;
}

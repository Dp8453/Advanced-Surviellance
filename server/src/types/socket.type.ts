export interface VideoProgressEvent {
  videoId: string;
  stage: 'waiting' | 'uploading' | 'extracting' | 'thumbnail' | 'analyzing' | 'completed' | 'failed';
  progress: number;
  message: string;
  thumbnailUrl?: string;
}

export interface DetectionCreatedEvent {
  id: string;
  videoId: string;
  cameraName: string;
  cameraId: string;
  timestamp: number;
  formattedTime: string;
  confidence: number;
  location: { lat: number; lng: number };
  clothing: { shirt_type: string; shirt_color: string; pants_type: string; pants_color: string };
  accessories: string[];
  gender_estimate: string;
  description: string;
  tags: string[];
  frameUrl: string;
  createdAt?: string;
}

export interface NotificationEvent {
  id: string;
  type: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  userId?: string;
  role?: string;
  cameraId?: string;
  metadata?: Record<string, any>;
}

export interface SystemHealthEvent {
  onlineUsers: number;
  connectedOperators: number;
  activeSockets: number;
  server: {
    status: 'nominal' | 'degraded' | 'critical';
    uptime: number;
    memoryUsageMb: number;
  };
  redis: {
    isConnected: boolean;
    latencyMs: number;
  };
  bullmq: {
    activeJobs: number;
    waitingJobs: number;
    completedJobs: number;
    failedJobs: number;
  };
  workers: {
    status: 'active' | 'degraded' | 'offline';
    activeWorkers: number;
  };
  cameras: {
    total: number;
    active: number;
  };
  timestamp: string;
}

export interface ServerToClientEvents {
  connect_acknowledged: (data: { socketId: string; user: { id: string; email: string; role: string } }) => void;
  room_joined: (data: { room: string }) => void;
  room_left: (data: { room: string }) => void;
  error_event: (data: { message: string; code?: string }) => void;
  ping_response: (data: { timestamp: number }) => void;
  video_progress: (data: VideoProgressEvent) => void;
  video_status_changed: (data: { videoId: string; status: string }) => void;
  video_completed: (data: { videoId: string; totalDetections: number; thumbnailUrl?: string }) => void;
  video_failed: (data: { videoId: string; error: string }) => void;
  detection_created: (data: DetectionCreatedEvent) => void;
  dashboard_metrics_updated: (data: { totalVideos: number; totalDetections: number; activeCameras: number; pendingProcessing: number }) => void;
  notification_created: (data: NotificationEvent) => void;
  system_health_updated: (data: SystemHealthEvent) => void;
}

export interface ClientToServerEvents {
  join_room: (room: string) => void;
  leave_room: (room: string) => void;
  ping_request: () => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

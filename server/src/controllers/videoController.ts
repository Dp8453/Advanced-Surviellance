import { Request, Response, NextFunction } from 'express';
import { videoService } from '../services/videoService';
import { UploadVideoDto, DeleteVideoParamDto } from '../dtos/video.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Get all surveillance video records sorted by creation date.
 */
export const getVideos = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const videos = await videoService.getVideos();
  ApiResponse.success(res, videos, 'Surveillance videos retrieved successfully', 200);
});

/**
 * Handle new video upload and trigger background ingestion.
 */
export const uploadVideo = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: UploadVideoDto = {
    cameraName: req.body.cameraName,
    cameraId: req.body.cameraId,
    ipAddress: req.body.ipAddress,
    latitude: parseFloat(req.body.latitude),
    longitude: parseFloat(req.body.longitude),
    recordingStartTime: new Date(req.body.recordingStartTime),
  };

  const newVideo = await videoService.uploadVideo(req.file, dto);
  ApiResponse.success(
    res,
    { video: newVideo },
    'Surveillance video feed accepted and queuing for processing.',
    202
  );
});

/**
 * Delete a video and all associated detections.
 */
export const deleteVideo = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const paramDto: DeleteVideoParamDto = {
    id: req.params.id as string,
  };

  const result = await videoService.deleteVideo(paramDto);
  ApiResponse.success(res, result, 'Video and incident tags deleted successfully', 200);
});

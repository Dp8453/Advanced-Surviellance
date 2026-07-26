import { Request, Response, NextFunction } from 'express';
import { mapService } from '../services/mapService';
import { MapTrailQueryDto } from '../dtos/map.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { mapsConfig } from '../config/maps.config';
import { cacheHelper } from '../utils/cacheHelper';

/**
 * Returns tracking trail points formatted for map visualization.
 */
export const getMapTrail = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: MapTrailQueryDto = {
    query: (req.query.query as string) || '',
  };

  const sortedDetections = await mapService.getMapTrail(dto);
  ApiResponse.success(res, sortedDetections, 'Geolocation tracking trail compiled successfully', 200);
});

/**
 * Returns Google Maps API key configuration to client safely with caching.
 */
export const getMapConfig = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const mapConfigData = await cacheHelper.getOrSet('cache:map:config', 300, async () => {
    return { apiKey: mapsConfig.apiKey || '' };
  });

  ApiResponse.success(
    res,
    mapConfigData,
    'Google Maps configuration retrieved successfully',
    200
  );
});

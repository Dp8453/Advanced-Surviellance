import { Request, Response, NextFunction } from 'express';
import { searchService } from '../services/searchService';
import { SearchQueryDto } from '../dtos/search.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Searches indexed detections by natural language terms.
 */
export const searchDetections = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: SearchQueryDto = {
    query: (req.query.query as string) || '',
  };

  const results = await searchService.searchDetections(dto);
  ApiResponse.success(res, results, 'Detection search executed successfully', 200);
});

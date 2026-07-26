import { Response } from 'express';
import { AuthenticatedRequest } from '../interfaces/express.interface';
import { investigationService } from '../services/investigationService';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const createInvestigation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const result = await investigationService.createInvestigation(userId, req.body);
  return ApiResponse.success(res, result, 'Investigation case created successfully.', 201);
});

export const getUserInvestigations = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const result = await investigationService.getUserInvestigations(userId);
  return ApiResponse.success(res, result, 'User investigation cases retrieved successfully.');
});

export const getInvestigationById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id as string;
  const result = await investigationService.getInvestigationById(id);
  return ApiResponse.success(res, result, 'Investigation case retrieved successfully.');
});

export const toggleBookmark = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id as string;
  const result = await investigationService.toggleBookmark(id, req.body);
  return ApiResponse.success(res, result, 'Investigation bookmark toggled successfully.');
});

export const exportInvestigationReport = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id as string;
  const result = await investigationService.exportInvestigationReport(id);
  return ApiResponse.success(res, result, 'Investigation case report exported successfully.');
});

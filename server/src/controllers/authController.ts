import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { SignupDto, LoginDto, RefreshTokenDto } from '../dtos/auth.dto';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';

/**
 * Register a new operator.
 */
export const signup = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: SignupDto = {
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    role: req.body.role,
  };

  const result = await authService.signup(dto);
  ApiResponse.success(res, result, 'Operator registered successfully', 201);
});

/**
 * Authenticate operator credentials.
 */
export const login = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: LoginDto = {
    email: req.body.email,
    password: req.body.password,
  };

  const result = await authService.login(dto);
  ApiResponse.success(res, result, 'Authentication successful', 200);
});

/**
 * Refresh Access Token using Refresh Token with Token Rotation.
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: RefreshTokenDto = {
    refreshToken: req.body.refreshToken,
  };

  const result = await authService.refreshToken(dto);
  ApiResponse.success(res, result, 'Access token refreshed successfully', 200);
});

/**
 * Logout session and invalidate refresh token.
 */
export const logout = asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const dto: RefreshTokenDto = {
    refreshToken: req.body.refreshToken,
  };

  const result = await authService.logout(dto);
  ApiResponse.success(res, result, 'Session logged out successfully', 200);
});

/**
 * Fetch current authenticated user.
 */
export const getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const user = await authService.getProfile(req.user!.id);
  ApiResponse.success(res, user, 'User profile retrieved successfully', 200);
});

import { Response } from 'express';

export interface ApiResponseFormat<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: any;
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message: string = 'Operation completed successfully',
    statusCode: number = 200,
    meta?: any
  ): void {
    const responsePayload: ApiResponseFormat<T> = {
      success: true,
      message,
      data,
      ...(meta !== undefined && { meta }),
    };

    res.status(statusCode).json(responsePayload);
  }

  static error(
    res: Response,
    message: string = 'An error occurred during processing',
    statusCode: number = 500,
    errors?: any
  ): void {
    const responsePayload = {
      success: false,
      message,
      ...(errors && { errors }),
    };

    res.status(statusCode).json(responsePayload);
  }
}

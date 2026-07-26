import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let error = { ...err };
  error.message = err.message || 'An unhandled server execution failure occurred.';
  error.statusCode = err.statusCode || 500;
  error.status = err.status || 'error';

  // Handle Zod Validation Error
  if (err instanceof ZodError || err.name === 'ZodError') {
    const formattedIssues = (err.issues || []).map((issue: any) => `${issue.path.join('.')}: ${issue.message}`);
    const message = `Validation error. ${formattedIssues.join('; ')}`;
    error = new AppError(message, 400);
  }

  // Handle Mongoose CastError (Invalid ID)
  if (err.name === 'CastError') {
    const message = `Resource not found. Invalid field: ${err.path}`;
    error = new AppError(message, 400);
  }

  // Handle Mongoose Duplicate Key Error
  if (err.code === 11000) {
    const key = Object.keys(err.keyValue || {})[0] || 'field';
    const message = `Duplicate value entered for ${key}. Please use another value.`;
    error = new AppError(message, 400);
  }

  // Handle Mongoose ValidationError
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((val: any) => val.message);
    const message = `Invalid input data. ${messages.join('. ')}`;
    error = new AppError(message, 400);
  }

  // Handle JWT Errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Access denied. Invalid security token.', 401);
  }

  if (err.name === 'TokenExpiredError') {
    error = new AppError('Access denied. Security token expired.', 401);
  }

  // Log error details using Pino structured logger
  if (process.env.NODE_ENV !== 'test') {
    logger.error(
      {
        method: req.method,
        url: req.originalUrl,
        statusCode: error.statusCode,
        isOperational: error.isOperational,
        err: !error.isOperational ? err : undefined,
      },
      error.message
    );
  }

  // Send standardized API error response
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    status: error.status,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

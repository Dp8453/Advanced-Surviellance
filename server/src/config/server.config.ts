import { env } from './env';

export const serverConfig = {
  env: env.NODE_ENV,
  port: env.PORT,
  isProduction: env.NODE_ENV === 'production',
  isDevelopment: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',
  logLevel: process.env.LOG_LEVEL || 'info',
};

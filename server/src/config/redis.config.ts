import { env } from './env';

export const redisConfig = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  uri: process.env.REDIS_URI || undefined,
  maxRetriesPerRequest: 3,
  connectTimeout: 5000, // 5 seconds connection timeout
};

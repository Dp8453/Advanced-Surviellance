import Redis from 'ioredis';
import { redisConfig } from '../config/redis.config';
import { logger } from '../utils/logger';

export class RedisService {
  private client: Redis | null = null;
  private isConnected: boolean = false;

  constructor() {
    this.initClient();
  }

  private initClient(): void {
    try {
      const options: any = {
        host: redisConfig.host,
        port: redisConfig.port,
        password: redisConfig.password,
        connectTimeout: redisConfig.connectTimeout,
        maxRetriesPerRequest: 1, // Fail fast on unavailable commands
        enableOfflineQueue: false, // Prevent queuing commands when Redis is offline
        retryStrategy: (times: number) => {
          if (times > 5) {
            // Stop spamming reconnect logs after 5 attempts
            return null;
          }
          return Math.min(times * 500, 2000);
        },
      };

      if (redisConfig.uri) {
        this.client = new Redis(redisConfig.uri, options);
      } else {
        this.client = new Redis(options);
      }

      this.attachEventListeners();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.warn({ err: errorMessage }, 'Redis client initialization failed. Operating in fallback offline mode.');
      this.isConnected = false;
    }
  }

  private attachEventListeners(): void {
    if (!this.client) return;

    this.client.on('connect', () => {
      logger.info({ host: redisConfig.host, port: redisConfig.port }, 'Redis connection established.');
    });

    this.client.on('ready', () => {
      this.isConnected = true;
      logger.info('Redis client ready for commands.');
    });

    this.client.on('error', (err: Error) => {
      this.isConnected = false;
      logger.warn({ err: err.message }, 'Redis connection error. Application fallback active.');
    });

    this.client.on('reconnecting', () => {
      logger.info('Attempting Redis reconnection...');
    });

    this.client.on('end', () => {
      this.isConnected = false;
      logger.info('Redis client connection ended.');
    });
  }

  public getClient(): Redis | null {
    return this.client;
  }

  public isReady(): boolean {
    return this.isConnected && this.client !== null && this.client.status === 'ready';
  }

  public async get(key: string): Promise<string | null> {
    if (!this.isReady()) return null;
    try {
      return await this.client!.get(key);
    } catch (err: unknown) {
      logger.warn({ key }, 'Redis GET operation failed soft.');
      return null;
    }
  }

  public async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!this.isReady()) return;
    try {
      if (ttlSeconds) {
        await this.client!.set(key, value, 'EX', ttlSeconds);
      } else {
        await this.client!.set(key, value);
      }
    } catch (err: unknown) {
      logger.warn({ key }, 'Redis SET operation failed soft.');
    }
  }

  public async del(key: string): Promise<void> {
    if (!this.isReady()) return;
    try {
      await this.client!.del(key);
    } catch (err: unknown) {
      logger.warn({ key }, 'Redis DEL operation failed soft.');
    }
  }

  public async healthCheck(): Promise<{ isConnected: boolean; status: string; latencyMs?: number }> {
    if (!this.client || !this.isConnected) {
      return { isConnected: false, status: 'offline' };
    }

    const start = Date.now();
    try {
      const pingRes = await this.client.ping();
      const latencyMs = Date.now() - start;
      return {
        isConnected: pingRes === 'PONG',
        status: pingRes === 'PONG' ? 'nominal' : 'degraded',
        latencyMs,
      };
    } catch (err: unknown) {
      return { isConnected: false, status: 'offline' };
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
        logger.info('Redis connection closed gracefully.');
      } catch (err) {
        this.client.disconnect();
      } finally {
        this.isConnected = false;
      }
    }
  }
}

export const redisService = new RedisService();

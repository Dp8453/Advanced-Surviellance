import { redisService } from '../services/redisService';
import { logger } from '../utils/logger';

export class CacheHelper {
  /**
   * Transparently retrieves cached value or executes fetcher fallback and caches result.
   */
  async getOrSet<T>(key: string, ttlSeconds: number, fetcher: () => Promise<T>): Promise<T> {
    if (redisService.isReady()) {
      try {
        const cachedData = await redisService.get(key);
        if (cachedData) {
          logger.debug({ key }, '[Cache HIT] Returning cached data');
          return JSON.parse(cachedData) as T;
        }
      } catch (err: unknown) {
        logger.warn({ key }, '[Cache] Redis read error, falling back to database fetcher');
      }
    }

    // Cache Miss or Redis Offline: Execute fresh fetcher
    const freshData = await fetcher();

    // Cache fresh result asynchronously if Redis is ready
    if (redisService.isReady() && freshData !== null && freshData !== undefined) {
      try {
        await redisService.set(key, JSON.stringify(freshData), ttlSeconds);
        logger.debug({ key, ttlSeconds }, '[Cache MISS] Cached fresh data');
      } catch (err: unknown) {
        logger.warn({ key }, '[Cache] Redis write error, proceeding without caching');
      }
    }

    return freshData;
  }

  /**
   * Directly retrieves typed item from cache or null if missing.
   */
  async get<T>(key: string): Promise<T | null> {
    if (!redisService.isReady()) return null;
    try {
      const data = await redisService.get(key);
      return data ? (JSON.parse(data) as T) : null;
    } catch (_) {
      return null;
    }
  }

  /**
   * Directly sets typed item in cache with TTL in seconds.
   */
  async set<T>(key: string, value: T, ttlSeconds: number = 86400): Promise<void> {
    if (!redisService.isReady()) return;
    try {
      await redisService.set(key, JSON.stringify(value), ttlSeconds);
    } catch (_) {}
  }

  /**
   * Manually invalidates a specific cache key.
   */
  async invalidate(key: string): Promise<void> {
    if (!redisService.isReady()) return;
    try {
      await redisService.del(key);
      logger.debug({ key }, '[Cache Invalidate] Key deleted');
    } catch (err: unknown) {
      logger.warn({ key }, '[Cache Invalidate] Error deleting key');
    }
  }

  /**
   * Invalidates multiple cache keys matching a pattern.
   */
  async invalidatePattern(pattern: string): Promise<void> {
    if (!redisService.isReady()) return;
    const client = redisService.getClient();
    if (!client) return;

    try {
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(...keys);
        logger.info({ pattern, count: keys.length }, '[Cache Invalidate] Purged matching cache keys');
      }
    } catch (err: unknown) {
      logger.warn({ pattern }, '[Cache Invalidate] Error invalidating pattern keys');
    }
  }
}

export const cacheHelper = new CacheHelper();

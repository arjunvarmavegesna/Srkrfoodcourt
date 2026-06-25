import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/configuration';

/**
 * Small KV abstraction used for OTP storage / short-lived caches.
 * Uses Redis when REDIS_URL is configured, otherwise an in-memory map
 * with TTL eviction (fine for single-instance dev, NOT for prod scale).
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly redis: Redis | null;
  private readonly mem = new Map<string, { value: string; expiresAt: number }>();

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    if (config.redisUrl) {
      this.redis = new Redis(config.redisUrl, { maxRetriesPerRequest: 3, lazyConnect: false });
      this.redis.on('error', (e) => this.logger.error(`Redis error: ${e.message}`));
      this.logger.log('CacheService using Redis');
    } else {
      this.redis = null;
      this.logger.warn('REDIS_URL not set — using in-memory cache (dev only)');
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.redis) {
      if (ttlSeconds) await this.redis.set(key, value, 'EX', ttlSeconds);
      else await this.redis.set(key, value);
      return;
    }
    this.mem.set(key, { value, expiresAt: ttlSeconds ? this.now() + ttlSeconds * 1000 : Infinity });
  }

  async get(key: string): Promise<string | null> {
    if (this.redis) return this.redis.get(key);
    const entry = this.mem.get(key);
    if (!entry) return null;
    if (entry.expiresAt < this.now()) {
      this.mem.delete(key);
      return null;
    }
    return entry.value;
  }

  async del(key: string): Promise<void> {
    if (this.redis) {
      await this.redis.del(key);
      return;
    }
    this.mem.delete(key);
  }

  /** Increment a counter and ensure a TTL is set (sliding window rate-limit primitive). */
  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    if (this.redis) {
      const n = await this.redis.incr(key);
      if (n === 1) await this.redis.expire(key, ttlSeconds);
      return n;
    }
    const entry = this.mem.get(key);
    const valid = entry && entry.expiresAt >= this.now();
    const n = valid ? Number(entry!.value) + 1 : 1;
    this.mem.set(key, {
      value: String(n),
      expiresAt: valid ? entry!.expiresAt : this.now() + ttlSeconds * 1000,
    });
    return n;
  }

  // Date.now is intentionally wrapped so the rest of the code stays testable.
  private now(): number {
    return Date.now();
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis?.quit();
  }
}

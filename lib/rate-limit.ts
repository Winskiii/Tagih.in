import 'server-only';

import { env, isUpstashConfigured } from '@/lib/env';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

/**
 * Fixed-window rate limiter backed by Upstash Redis REST pipeline.
 * Fails open cleanly when Upstash is not configured or temporarily unreachable.
 */
export async function checkRateLimit(opts: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = opts;

  if (!isUpstashConfigured()) {
    return {
      allowed: true,
      limit,
      remaining: limit,
      resetSeconds: windowSeconds,
    };
  }

  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  const redisKey = `tagihin:rl:${key}:${bucket}`;
  const baseUrl = env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, '');

  try {
    const res = await fetch(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, windowSeconds, 'NX'],
      ]),
      cache: 'no-store',
    });

    if (!res.ok) {
      return {
        allowed: true,
        limit,
        remaining: limit,
        resetSeconds: windowSeconds,
      };
    }

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    const remaining = Math.max(0, limit - count);
    const elapsed = Math.floor(Date.now() / 1000) % windowSeconds;

    return {
      allowed: count <= limit,
      limit,
      remaining,
      resetSeconds: Math.max(1, windowSeconds - elapsed),
    };
  } catch {
    return {
      allowed: true,
      limit,
      remaining: limit,
      resetSeconds: windowSeconds,
    };
  }
}

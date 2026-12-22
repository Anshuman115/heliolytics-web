import 'server-only';
import { isIP } from 'node:net';

export const LOGIN_MAX_ATTEMPTS = 10;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_MAX_ENTRIES = 10_000;

export type LoginDecision =
  | { status: 'allowed' }
  | { status: 'limited'; retryAfterSec: number }
  | { status: 'invalid-client' };

export type LoginGuard = {
  check(request: Request): LoginDecision;
  size(): number;
};

type Bucket = { count: number; resetAt: number };

/**
 * Bounded, expiring login limiter. Production trusts one syntactically valid
 * CF-Connecting-IP because Next exposes no socket peer; local development uses
 * one shared bucket and ignores every forwarded header.
 */
export function createLoginGuard(options: { trustedProxy: boolean }): LoginGuard {
  // Insertion order is recency order: every attempt re-inserts its key.
  const buckets = new Map<string, Bucket>();

  function clientKey(request: Request): string | null {
    if (!options.trustedProxy) return 'local';
    const value = request.headers.get('cf-connecting-ip')?.trim() ?? '';
    if (value.includes(',') || isIP(value) === 0) return null;
    return value;
  }

  return {
    check(request) {
      const key = clientKey(request);
      if (key === null) return { status: 'invalid-client' };

      const at = Date.now();
      const existing = buckets.get(key);
      const bucket: Bucket =
        existing === undefined || at >= existing.resetAt
          ? { count: 0, resetAt: at + LOGIN_WINDOW_MS }
          : existing;
      buckets.delete(key);
      buckets.set(key, bucket);
      bucket.count += 1;
      const keys = buckets.keys();
      for (let oldest = keys.next(); !oldest.done; oldest = keys.next()) {
        if (buckets.size <= LOGIN_MAX_ENTRIES && at < buckets.get(oldest.value)!.resetAt) break;
        buckets.delete(oldest.value);
      }

      if (bucket.count <= LOGIN_MAX_ATTEMPTS) return { status: 'allowed' };
      return {
        status: 'limited',
        retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - at) / 1000)),
      };
    },
    size() {
      return buckets.size;
    },
  };
}

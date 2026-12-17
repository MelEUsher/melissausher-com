// Ported verbatim in behavior from TFRD src/lib/rate-limit.ts: an in-memory
// fixed window, 5 requests per 60 seconds per key.
//
// Honest limit: on Netlify Functions each warm instance keeps its own count and
// a cold start resets it. This slows one noisy client; it does not stop a
// distributed one. If spam gets through, the next step is a shared store.

type RateLimitEntry = {
  count: number;
  expiresAt: number;
};

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const VISITS = new Map<string, RateLimitEntry>();

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  reset: number;
};

export const enforceRateLimit = (
  identifier: string,
  limit = MAX_REQUESTS,
  windowMs = WINDOW_MS,
  now = Date.now(),
): RateLimitResult => {
  const existing = VISITS.get(identifier);

  if (!existing || existing.expiresAt <= now) {
    const expiresAt = now + windowMs;
    VISITS.set(identifier, { count: 1, expiresAt });
    return { success: true, remaining: limit - 1, reset: expiresAt };
  }

  if (existing.count >= limit) {
    return { success: false, remaining: 0, reset: existing.expiresAt };
  }

  existing.count += 1;
  return {
    success: true,
    remaining: Math.max(0, limit - existing.count),
    reset: existing.expiresAt,
  };
};

/** Clears the in-memory buckets. Intended for tests. */
export const resetRateLimit = () => {
  VISITS.clear();
};

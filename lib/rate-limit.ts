/**
 * Rate limiter sederhana berbasis memori (fixed-window). Cukup untuk satu
 * instance proses (fase awal). Dipakai mis. endpoint login & create-booking.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  ok: boolean;
  /** Detik hingga jendela direset (saat ditolak). */
  retryAfter: number;
}

/** Catat satu percobaan untuk `key`; tolak bila melebihi `limit` per `windowMs`. */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

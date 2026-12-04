// ============================================================
// In-memory fixed-window rate limiter
//
// The expensive endpoints are the LLM ones: every uncached call spends the
// owner's Gemini quota. Limits are per client IP per window.
//
// A single Render instance keeps one map, which is what the free plan runs.
// Horizontal scaling would need a shared store (Redis); that is documented as
// a known limitation rather than pretended away.
// ============================================================

import type { NextFunction, Request, Response } from "express";

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  /** Distinguishes independent limits that happen to share an IP. */
  scope: string;
}

export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();

  // Keep the map from growing without bound on a long-lived process.
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, options.windowMs);
  // Do not keep the process alive just for the sweeper.
  sweep.unref?.();

  function keyFor(req: Request): string {
    // Render terminates TLS in front of the app, so trust the platform's
    // forwarded address. app.set("trust proxy", 1) makes req.ip that value.
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    return `${options.scope}:${ip}`;
  }

  return function rateLimit(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const key = keyFor(req);
    const existing = buckets.get(key);
    const bucket = existing && existing.resetAt > now ? existing : { count: 0, resetAt: now + options.windowMs };

    bucket.count += 1;
    buckets.set(key, bucket);

    const remaining = Math.max(0, options.max - bucket.count);
    res.setHeader("RateLimit-Limit", String(options.max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil((bucket.resetAt - now) / 1000)));

    if (bucket.count > options.max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({
        error: "Too many requests",
        retryAfterSeconds: retryAfter,
      });
      return;
    }

    next();
  };
}

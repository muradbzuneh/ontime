import rateLimit, { type Options } from "express-rate-limit";
import { RateLimitedError } from "../errors/app-error.js";

/**
 * Builds an Express rate limiter that emits the standard `429 RATE_LIMITED` error.
 */
export function createRateLimiter(options: {
  windowMs: number;
  limit: number;
  message?: string;
}): ReturnType<typeof rateLimit> {
  const config: Partial<Options> = {
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new RateLimitedError(options.message));
    },
  };

  return rateLimit(config);
}

/**
 * Strict limiter for `/api/auth/*` endpoints (OTP requests, login attempts).
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many authentication attempts. Please try again later.",
});

/**
 * Limiter for `/api/v1/uploads/presign`.
 */
export const uploadRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  message: "Too many upload requests. Please slow down.",
});

/**
 * Limiter for `/api/v1/orders` mutations.
 */
export const orderRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  message: "Too many order requests. Please try again shortly.",
});

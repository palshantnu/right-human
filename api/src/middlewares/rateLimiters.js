import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import { error } from '../utils/response.js';

// Note: the default store is in-memory (per PM2 instance). Use a Redis store when scaling out.
const handler = (_req, res) => error(res, 'Too Many Attempts.', 429);

export const apiLimiter = rateLimit({
  windowMs: config.http.rateLimitWindowMs,
  limit: config.http.rateLimitMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler,
});

export const loginLimiter = rateLimit({
  windowMs: config.http.rateLimitWindowMs,
  limit: config.http.loginRateLimitMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler,
});

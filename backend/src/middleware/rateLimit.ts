import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';

// In memory: resets on restart, enough for a single server
export function rateLimit(max: number, windowMs = 60_000) {
  const hits = new Map<string, { count: number; reset: number }>();
  return createMiddleware(async (c, next) => {
    const key = c.req.header('x-forwarded-for')?.split(',')[0] ?? 'local';
    const now = Date.now();
    let hit = hits.get(key);
    if (!hit || hit.reset < now) hits.set(key, (hit = { count: 0, reset: now + windowMs }));
    if (++hit.count > max) throw new AppError('Too many requests', 429);
    await next();
  });
}

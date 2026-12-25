import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';

const hits = new Map<string, { count: number; reset: number }>();

// In memory: resets on restart and is per isolate, so use a shared store for global limits.
export function rateLimit(max: number, windowMs = 60_000) {
  return createMiddleware(async (c, next) => {
    const key = c.req.header('x-forwarded-for')?.split(',')[0] ?? 'local';
    const now = Date.now();
    let hit = hits.get(key);
    if (!hit || hit.reset < now) hits.set(key, (hit = { count: 0, reset: now + windowMs }));
    if (++hit.count > max) throw new AppError('Too many requests', 429);
    await next();
  });
}

export const authRateLimit = createMiddleware(async (c, next) => {
  const path = new URL(c.req.url).pathname;
  const isSignIn = path.endsWith('/sign-in/email');
  const isReset = path.endsWith('/forget-password') || path.endsWith('/reset-password');
  if (!isSignIn && !isReset) return next();

  let email = '';
  try {
    const body = (await c.req.raw.clone().json().catch(() => ({}))) as { email?: string };
    email = (body.email ?? '').toLowerCase();
  } catch {
    email = '';
  }

  const key = `${c.req.header('x-forwarded-for')?.split(',')[0] ?? 'local'}:${email || '-'}:${isSignIn ? 'in' : 'reset'}`;
  const max = isSignIn ? 10 : 5;
  const windowMs = isSignIn ? 15 * 60_000 : 60 * 60_000;
  const now = Date.now();
  let hit = hits.get(key);
  if (!hit || hit.reset < now) hits.set(key, (hit = { count: 0, reset: now + windowMs }));
  if (++hit.count > max) throw new AppError('Too many attempts', 429);
  await next();
});
import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import type { AuthEnv } from './auth';

export const requireAdmin = createMiddleware<AuthEnv>(async (c, next) => {
  if (c.get('user').role !== 'admin') throw new AppError('Not allowed', 403);
  await next();
});

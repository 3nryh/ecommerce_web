import { createMiddleware } from 'hono/factory';
import { auth, type AuthUser } from '../lib/auth';
import { AppError } from '../lib/errors';

export type AuthEnv = { Variables: { user: AuthUser } };

export const requireAuth = createMiddleware<AuthEnv>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw new AppError('Please log in', 401);
  if (session.user.status !== 'active') throw new AppError('Account suspended', 403);
  c.set('user', session.user);
  await next();
});

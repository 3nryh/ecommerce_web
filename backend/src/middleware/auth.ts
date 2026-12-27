import { createMiddleware } from 'hono/factory';
import { auth, type AuthUser } from '../lib/auth';
import { AppError } from '../lib/errors';
import { db } from '../db/client';
import { user } from '../db/schema/auth';
import { eq } from 'drizzle-orm';

export type AuthEnv = { Variables: { user: AuthUser } };

type AuthUserExt = AuthUser & {
  status?: string;
  suspendedUntil?: string | null;
  suspensionReason?: string | null;
};

const suspensionBlock = (u: AuthUserExt): { kind: 'blocked'; message: string } | { kind: 'expired' } | null => {
  if (u.status !== 'suspended') return null;
  if (!u.suspendedUntil) {
    return { kind: 'blocked', message: 'Your account is suspended indefinitely. Contact support if you need help.' };
  }
  const exp = new Date(u.suspendedUntil).getTime();
  if (isNaN(exp)) {
    return { kind: 'blocked', message: 'Your account is suspended. Contact support if you need help.' };
  }
  if (exp <= Date.now()) return { kind: 'expired' };
  return {
    kind: 'blocked',
    message: `Your account is suspended until ${new Date(u.suspendedUntil).toLocaleString()}. Contact support if you need help.`,
  };
};

const clearSuspension = async (id: string) => {
  await db
    .update(user)
    .set({ status: 'active', suspendedUntil: null, suspensionReason: null })
    .where(eq(user.id, id));
};

export const requireAuth = createMiddleware<AuthEnv>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw new AppError('Please log in', 401);
  const u = session.user as AuthUserExt;
  const block = suspensionBlock(u);
  if (block?.kind === 'expired') {
    await clearSuspension(u.id);
  } else if (block) {
    throw new AppError(block.message, 403);
  }
  c.set('user', session.user);
  await next();
});

export const suspendGuard = createMiddleware(async (c, next) => {
  if (c.req.method !== 'POST') return next();
  let body: { email?: string } | null = null;
  try {
    body = await c.req.raw.clone().json().catch(() => null);
  } catch {
    // non-json body; let auth handler deal with it
  }
  const email = body?.email;
  if (email) {
    const [u] = await db.select().from(user).where(eq(user.email, email));
    if (u) {
      const ext = u as AuthUserExt;
      const block = suspensionBlock(ext);
      if (block?.kind === 'expired') {
        await clearSuspension(u.id);
      } else if (block) {
        throw new AppError(block.message, 403);
      }
    }
  }
  await next();
});

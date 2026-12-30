import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { errorLogs, cartQuantityLogs } from '../../db/schema';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DEDUP_WINDOW_MS = 5 * 60 * 1000; // group repeats within 5 min
const MAX_LOGS_PER_FINGERPRINT_PER_HOUR = 10;

// Strip sensitive fields from any meta payload.
function scrubMeta(meta: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const sensitive = /password|token|secret|card|cvv|pan|authorization/i;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (sensitive.test(k)) continue;
    if (typeof v === 'string' && v.length > 500) out[k] = v.slice(0, 500);
    else out[k] = v;
  }
  return out;
}

export type ErrorLogInput = {
  source?: 'frontend' | 'backend' | 'webhook';
  page?: string;
  action?: string;
  errorMessage: string;
  statusCode?: number;
  device?: string;
  userId?: string | null;
  meta?: Record<string, unknown>;
};

export const logError = async (input: ErrorLogInput): Promise<void> => {
  try {
    const fingerprint = `${input.source ?? 'frontend'}:${(input.errorMessage || '').slice(0, 120)}:${input.page ?? ''}`.slice(0, 255);

    // Rate limit: if this fingerprint has been logged > MAX per hour, skip.
    const [recent] = await db
      .select({ count: sql<number>`count(*)` })
      .from(errorLogs)
      .where(and(eq(errorLogs.fingerprint, fingerprint), gte(errorLogs.lastSeenAt, new Date(Date.now() - 60 * 60 * 1000))));
    if (Number(recent?.count ?? 0) >= MAX_LOGS_PER_FINGERPRINT_PER_HOUR) return;

    // Dedup: if an identical unresolved log exists within DEDUP window, increment count.
    const [existing] = await db
      .select()
      .from(errorLogs)
      .where(and(eq(errorLogs.fingerprint, fingerprint), eq(errorLogs.resolved, false), gte(errorLogs.lastSeenAt, new Date(Date.now() - DEDUP_WINDOW_MS))))
      .orderBy(desc(errorLogs.lastSeenAt))
      .limit(1);

    if (existing) {
      await db
        .update(errorLogs)
        .set({ count: (existing.count ?? 1) + 1, lastSeenAt: new Date() })
        .where(eq(errorLogs.id, existing.id));
    } else {
      await db.insert(errorLogs).values({
        fingerprint,
        source: input.source ?? 'frontend',
        page: input.page ?? null,
        action: input.action ?? null,
        errorMessage: (input.errorMessage || 'Unknown error').slice(0, 2000),
        statusCode: input.statusCode ?? null,
        device: input.device ?? null,
        userId: input.userId ?? null,
        meta: scrubMeta(input.meta),
      });
    }

    // Opportunistic cleanup of logs older than 30 days.
    await db.delete(errorLogs).where(sql`${errorLogs.firstSeenAt} < now() - interval '30 days'`);
  } catch {
    // Failed logging must never break the site.
  }
};

export const listErrorLogs = async (opts?: { limit?: number; offset?: number; resolved?: boolean; source?: string }) => {
  const where = and(
    opts?.resolved !== undefined ? eq(errorLogs.resolved, opts.resolved) : undefined,
    opts?.source ? eq(errorLogs.source, opts.source) : undefined,
  );
  const rows = await db
    .select()
    .from(errorLogs)
    .where(where)
    .orderBy(desc(errorLogs.lastSeenAt))
    .limit(opts?.limit ?? 100)
    .offset(opts?.offset ?? 0);
  return rows;
};

export const getUnresolvedErrorCount = async (): Promise<number> => {
  const [r] = await db.select({ count: sql<number>`count(*)` }).from(errorLogs).where(eq(errorLogs.resolved, false));
  return Number(r?.count ?? 0);
};

export const resolveErrorLog = async (id: string, actorUserId: string): Promise<void> => {
  await db
    .update(errorLogs)
    .set({ resolved: true, resolvedBy: actorUserId, resolvedAt: new Date() })
    .where(eq(errorLogs.id, id));
};

export const logCartQuantityChange = async (input: {
  userId?: string | null;
  productId?: string;
  cartItemId?: string;
  oldValue: number;
  newValue: number;
  trigger: string;
}): Promise<void> => {
  try {
    await db.insert(cartQuantityLogs).values({
      userId: input.userId ?? null,
      productId: input.productId ?? null,
      cartItemId: input.cartItemId ?? null,
      oldValue: input.oldValue,
      newValue: input.newValue,
      trigger: input.trigger,
    });
  } catch {
    // never break the site
  }
};

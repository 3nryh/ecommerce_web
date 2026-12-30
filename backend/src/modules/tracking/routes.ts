import { Hono } from 'hono';
import { db } from '../../db/client';
import { visitorEvents } from '../../db/schema';
import { sql } from 'drizzle-orm';

const tracking = new Hono();

tracking.post('/track', async (c) => {
  try {
    const body = await c.req.json();
    const { visitorId, eventType, userId } = body;
    if (!visitorId || !eventType) return c.json({ ok: false }, 400);
    // Exclude bots
    const ua = c.req.header('user-agent') ?? '';
    if (/bot|crawler|spider|scraper/i.test(ua)) return c.json({ ok: true });
    await db.insert(visitorEvents).values({
      visitorId,
      userId: userId || null,
      eventType,
      metadata: body.metadata ? JSON.stringify(body.metadata) : null,
    });
    return c.json({ ok: true });
  } catch {
    return c.json({ ok: false }, 500);
  }
});

// Link visitor to user on sign-in
tracking.post('/track/link', async (c) => {
  try {
    const body = await c.req.json();
    const { visitorId, userId } = body;
    if (!visitorId || !userId) return c.json({ ok: false }, 400);
    await db.update(visitorEvents).set({ userId }).where(sql`${visitorEvents.visitorId} = ${visitorId} and ${visitorEvents.userId} is null`);
    return c.json({ ok: true });
  } catch {
    return c.json({ ok: false }, 500);
  }
});

export { tracking as trackingRoutes };
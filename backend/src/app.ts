import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from './db/client';
import { onError } from './middleware/error';
import { requestLogger } from './middleware/requestLogger';

export const app = new Hono()
  .use(requestLogger)
  .get('/health', async (c) => {
    await db.execute(sql`select 1`);
    return c.json({ status: 'ok', app: 'HBstudio' });
  });

app.onError(onError);

export type AppType = typeof app;

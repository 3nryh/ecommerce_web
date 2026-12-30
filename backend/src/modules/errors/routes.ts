import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { logError } from './service';

const errorLogSchema = z.object({
  source: z.enum(['frontend', 'backend', 'webhook']).optional(),
  page: z.string().max(500).optional(),
  action: z.string().max(200).optional(),
  errorMessage: z.string().min(1).max(2000),
  statusCode: z.number().int().optional(),
  device: z.string().max(200).optional(),
  userId: z.string().optional().nullable(),
  meta: z.record(z.unknown()).optional(),
});

export const errorRoutes = new Hono()
  .post('/log', zValidator('json', errorLogSchema), async (c) => {
    const body = c.req.valid('json');
    // Fire and forget — never block the response.
    logError(body).catch(() => {});
    return c.json({ ok: true });
  });

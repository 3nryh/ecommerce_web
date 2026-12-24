import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAdmin } from '../../middleware/roles';
import { requireAuth } from '../../middleware/auth';
import { listAllOrders, listMessages, updateMessageStatus, updateOrderStatus } from './service';

export const adminRoutes = new Hono()
  .use(requireAuth, requireAdmin)
  .get('/ping', (c) => c.json({ ok: true }))
  .get('/orders', async (c) => c.json(await listAllOrders()))
  .patch(
    '/orders/:id/status',
    zValidator('json', z.object({ status: z.enum(['pending', 'paid', 'shipped', 'delivered', 'canceled']) })),
    async (c) => c.json(await updateOrderStatus(c.req.param('id'), c.req.valid('json').status)),
  )
  .get('/messages', async (c) => c.json(await listMessages()))
  .patch(
    '/messages/:id/status',
    zValidator('json', z.object({ status: z.enum(['new', 'read']) })),
    async (c) => c.json(await updateMessageStatus(c.req.param('id'), c.req.valid('json').status)),
  );
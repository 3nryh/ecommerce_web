import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { createOrder } from './schemas';
import { getOrder, listOrders, markOrderDelivered, placeOrder } from './service';

export const orderRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await listOrders(c.get('user').id)))
  .get('/:id', zValidator('param', z.object({ id: z.string().uuid() })), async (c) =>
    c.json(await getOrder(c.get('user').id, c.req.valid('param').id)),
  )
  .post('/', zValidator('json', createOrder), async (c) =>
    c.json(await placeOrder(c.get('user').id, c.req.valid('json')), 201),
  )
  .patch(
    '/:id/deliver',
    zValidator('param', z.object({ id: z.string().uuid() })),
    async (c) => {
      const userId = c.get('user').id;
      const { id } = c.req.valid('param');
      const updated = await markOrderDelivered(userId, id);
      return c.json(updated);
    },
  );

import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { addToCart, listCart, mergeCart, removeCartItem, updateCartItem } from './service';
import { addItem, cartQuery, updateQuantity } from './schemas';

const idParam = z.object({ id: z.string().uuid() });

export const cartRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await listCart(c.get('user').id)))
  .post('/items', zValidator('json', addItem), async (c) => c.json(await addToCart(c.get('user').id, c.req.valid('json')), 201))
  .patch(
    '/:id',
    zValidator('param', idParam),
    zValidator('json', updateQuantity),
    async (c) => c.json(await updateCartItem(c.get('user').id, c.req.valid('param').id, c.req.valid('json'))),
  )
  .delete('/:id', zValidator('param', idParam), async (c) => {
    await removeCartItem(c.get('user').id, c.req.valid('param').id);
    return c.json({ ok: true });
  })
  .post('/merge', zValidator('json', cartQuery), async (c) =>
    c.json(await mergeCart(c.get('user').id, c.req.valid('json').items)),
  );
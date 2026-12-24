import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { productParam } from '../profile/schemas';
import { addWish, listWishlist, removeWish } from './service';

export const wishlistRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await listWishlist(c.get('user').id)))
  .put('/:productId', zValidator('param', productParam), async (c) => {
    await addWish(c.get('user').id, c.req.valid('param').productId);
    return c.json({ ok: true });
  })
  .delete('/:productId', zValidator('param', productParam), async (c) => {
    await removeWish(c.get('user').id, c.req.valid('param').productId);
    return c.json({ ok: true });
  });

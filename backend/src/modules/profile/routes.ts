import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { idParam, newAddress, productParam, updateProfile } from './schemas';
import * as service from './service';

export const profileRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await service.getProfile(c.get('user').id)))
  .patch('/', zValidator('json', updateProfile), async (c) => {
    await service.saveProfile(c.get('user').id, c.req.valid('json'));
    return c.json({ ok: true });
  })
  .post('/addresses', zValidator('json', newAddress), async (c) => {
    await service.addAddress(c.get('user').id, c.req.valid('json'));
    return c.json({ ok: true }, 201);
  })
  .delete('/addresses/:id', zValidator('param', idParam), async (c) => {
    await service.removeAddress(c.get('user').id, c.req.valid('param').id);
    return c.json({ ok: true });
  })
  .get('/viewed', async (c) => c.json(await service.listViewed(c.get('user').id)))
  .post('/viewed/:productId', zValidator('param', productParam), async (c) => {
    await service.markViewed(c.get('user').id, c.req.valid('param').productId);
    return c.json({ ok: true });
  });

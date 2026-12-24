import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { updateMe } from './schemas';
import { updateName } from './service';

export const meRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', (c) => {
    const { id, name, email, role } = c.get('user');
    return c.json({ id, name, email, role });
  })
  .patch('/', zValidator('json', updateMe), async (c) => {
    await updateName(c.get('user').id, c.req.valid('json').name);
    return c.json({ ok: true });
  });

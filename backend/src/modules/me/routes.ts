import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { updateMe } from './schemas';
import { updateName, getPreferences, updatePreferences } from './service';

const preferencesInput = z.object({
  catalogSort: z.string().optional(),
  catalogFilters: z.record(z.string(), z.unknown()).optional(),
});

export const meRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', (c) => {
    const { id, name, email, role } = c.get('user');
    return c.json({ id, name, email, role });
  })
  .patch('/', zValidator('json', updateMe), async (c) => {
    await updateName(c.get('user').id, c.req.valid('json').name);
    return c.json({ ok: true });
  })
  .get('/preferences', async (c) => {
    const prefs = await getPreferences(c.get('user').id);
    return c.json(prefs);
  })
  .patch('/preferences', zValidator('json', preferencesInput), async (c) => {
    const { catalogSort, catalogFilters } = c.req.valid('json');
    await updatePreferences(c.get('user').id, catalogSort, catalogFilters);
    return c.json({ ok: true });
  });

import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { recommend } from './service';

export const recommendationRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await recommend(c.get('user').id)));

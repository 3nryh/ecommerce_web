import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { checkout } from './service';
import { checkoutInput } from './schemas';

export const checkoutRoutes = new Hono<AuthEnv>().post(
  '/',
  requireAuth,
  zValidator('json', checkoutInput),
  async (c) => c.json(await checkout(c.get('user').id, c.req.valid('json')), 201),
);
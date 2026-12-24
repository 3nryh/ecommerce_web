import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { AppError } from '../../lib/errors';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { startPayment as schema } from './schemas';
import { findPayment, settle, startPayment } from './service';

// With the mock provider, this call stands in for paying
export const paymentRoutes = new Hono<AuthEnv>()
  .use(requireAuth)
  .post('/', zValidator('json', schema), async (c) => {
    const { id, email } = c.get('user');
    return c.json(await startPayment(id, email, c.req.valid('json').orderId), 201);
  })
  .post('/:reference/verify', async (c) => {
    const reference = c.req.param('reference');
    const row = await findPayment(reference);
    if (!row || row.userId !== c.get('user').id) throw new AppError('Payment not found', 404);
    return c.json(await settle(reference));
  });

import { createHmac, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { env } from '../../env';
import { AppError } from '../../lib/errors';
import { findPayment, settle } from './service';

export const webhookRoutes = new Hono().post('/paystack', async (c) => {
  if (!env.PAYSTACK_SECRET_KEY) throw new AppError('Not found', 404);
  const body = await c.req.text();
  const expected = Buffer.from(
    createHmac('sha512', env.PAYSTACK_SECRET_KEY).update(body).digest('hex'),
  );
  const given = Buffer.from(c.req.header('x-paystack-signature') ?? '');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new AppError('Bad signature', 401);
  }
  const event = JSON.parse(body) as { event: string; data: { reference: string } };
  if (event.event === 'charge.success' && (await findPayment(event.data.reference))) {
    await settle(event.data.reference);
  }
  return c.json({ received: true });
});

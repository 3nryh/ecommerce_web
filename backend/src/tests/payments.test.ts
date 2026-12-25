import { createHmac } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { app } from '../app';
import { db } from '../db/client';
import { products } from '../db/schema';
import { createProduct, createUser, placeOrder, send } from './helpers';

async function startPayment() {
  const token = await createUser();
  const product = await createProduct(5);
  const { order } = await placeOrder(token, product.id);
  const res = await send('/payments', token, { orderId: order.id });
  const { reference } = (await res.json()) as { reference: string };
  return { token, product, order, reference };
}

const stockOf = async (id: string) =>
  (await db.select().from(products).where(eq(products.id, id)))[0]!.stockCount;

const webhook = (reference: string, secret: string) => {
  const body = JSON.stringify({ event: 'charge.success', data: { reference } });
  const signature = createHmac('sha512', secret).update(body).digest('hex');
  return app.request('/webhooks/paystack', {
    method: 'POST',
    headers: { 'x-paystack-signature': signature },
    body,
  });
};

describe('payments', () => {
  it('takes stock once however often the payment is confirmed', async () => {
    const { token, product, order, reference } = await startPayment();
    await send(`/payments/${reference}/verify`, token, undefined, 'POST');
    await webhook(reference, 'test_secret');
    await webhook(reference, 'test_secret');
    expect(await stockOf(product.id)).toBe(4);
    const saved = (await (await send(`/orders/${order.id}`, token)).json()) as {
      order: { status: string };
    };
    expect(saved.order.status).toBe('paid');
  });

  it('rejects a forged webhook', async () => {
    const { product, reference } = await startPayment();
    expect((await webhook(reference, 'wrong')).status).toBe(401);
    expect(await stockOf(product.id)).toBe(4);
  });
});

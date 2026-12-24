import { describe, expect, it } from 'vitest';
import { createProduct, createUser, placeOrder, send, shipping } from './helpers';

describe('orders', () => {
  it('uses the database price, not the price sent by the browser', async () => {
    const token = await createUser();
    const product = await createProduct();
    const res = await send('/orders', token, {
      items: [{ productId: product.id, quantity: 2, priceKobo: 1 }],
      shipping,
      totalKobo: 1,
    });
    expect(res.status).toBe(201);
    expect(((await res.json()) as { totalKobo: number }).totalKobo).toBe(1_000_000);
  });

  it('rejects more than is in stock', async () => {
    const product = await createProduct(1);
    const { res } = await placeOrder(await createUser(), product.id, 2);
    expect(res.status).toBe(409);
  });

  it('hides one customer’s order from another', async () => {
    const product = await createProduct();
    const { order } = await placeOrder(await createUser(), product.id);
    expect((await send(`/orders/${order.id}`, await createUser())).status).toBe(404);
  });
});

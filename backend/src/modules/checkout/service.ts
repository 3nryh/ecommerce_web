import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client';
import { orderItems, orders, payments as table, products, user } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { payments } from '../../lib/payments';
import { listCart } from '../cart/service';
import { createOrder } from '../orders/service';
import { checkoutInput } from './schemas';

type CheckoutInput = z.infer<typeof checkoutInput>;

export async function checkout(userId: string, input: CheckoutInput) {
  const cart = input.items
    ? { items: input.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) }
    : await listCart(userId);
  if (cart.items.length === 0) throw new AppError('Cart is empty', 409);

  const lines = cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity }));
  const order = await db.transaction((tx) =>
    createOrder(tx, userId, lines, input.shipping, input.note),
  );

  const [buyer] = await db.select().from(user).where(eq(user.id, userId));
  const reference = `hb_${randomUUID()}`;
  const [payment] = await db
    .insert(table)
    .values({ orderId: order.id, provider: payments.name, reference, amountKobo: order.totalKobo })
    .returning();

  try {
    const url = await payments.initialize({
      reference,
      email: buyer.email,
      amountKobo: order.totalKobo,
    });
    return { orderId: order.id, reference, paymentId: payment.id, url };
  } catch {
    await db.transaction(async (tx) => {
      await tx.update(table).set({ status: 'failed', updatedAt: new Date() }).where(eq(table.id, payment.id));
      await tx.update(orders).set({ status: 'cancelled', updatedAt: new Date() }).where(eq(orders.id, order.id));
      const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const line of lines) {
        await tx
          .update(products)
          .set({ stockCount: sql`${products.stockCount} + ${line.quantity}` })
          .where(eq(products.id, line.productId));
      }
    });
    throw new AppError('Could not start payment', 400);
  }
}
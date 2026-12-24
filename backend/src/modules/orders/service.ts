import { and, desc, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../../db/client';
import { orderItems, orders, products } from '../../db/schema';
import { AppError } from '../../lib/errors';
import type { createOrder } from './schemas';

export async function placeOrder(userId: string, input: z.infer<typeof createOrder>) {
  const wanted = new Map<string, number>();
  for (const i of input.items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);

  return db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(products)
      .where(and(inArray(products.id, [...wanted.keys()]), eq(products.active, true)));
    if (found.length !== wanted.size) throw new AppError('A product is no longer available', 409);

    // prices always come from the database, never from the browser
    const lines = found.map((p) => {
      const quantity = wanted.get(p.id)!;
      if (p.stock < quantity) throw new AppError(`Not enough stock for ${p.name}`, 409);
      return { productId: p.id, name: p.name, unitPriceKobo: p.priceKobo, quantity };
    });
    const totalKobo = lines.reduce((sum, l) => sum + l.unitPriceKobo * l.quantity, 0);
    if (totalKobo > 2_000_000_000) throw new AppError('Order is too large, please contact us');

    const [order] = await tx
      .insert(orders)
      .values({ userId, totalKobo, shipping: input.shipping, note: input.note })
      .returning();
    await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order!.id })));
    return order!;
  });
}

export const listOrders = (userId: string) =>
  db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));

export async function getOrder(userId: string, id: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.userId, userId)));
  if (!order) throw new AppError('Order not found', 404);
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  return { order, items };
}

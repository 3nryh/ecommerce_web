import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../../db/client';
import { auditLogs, orderItems, orders, products } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { createOrder as createOrderSchema } from './schemas';

type Line = { productId: string; quantity: number };

export async function placeOrder(userId: string, input: z.infer<typeof createOrderSchema>) {
  const wanted = new Map<string, number>();
  for (const i of input.items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.quantity);
  return db.transaction((tx) =>
    createOrder(tx, userId, [...wanted].map(([productId, quantity]) => ({ productId, quantity })), input.shipping, input.note),
  );
}

export async function createOrder(
  tx: typeof db,
  userId: string,
  lines: Line[],
  shipping: z.infer<typeof createOrderSchema>['shipping'],
  note?: string,
) {
  const unique = new Map<string, number>();
  for (const line of lines) unique.set(line.productId, (unique.get(line.productId) ?? 0) + line.quantity);

  const found = await tx
    .select()
    .from(products)
    .where(and(inArray(products.id, [...unique.keys()]), eq(products.isActive, true), sql`${products.deletedAt} is null`));
  if (found.length !== unique.size) throw new AppError('A product is no longer available', 409);

  const items = found.map((product) => {
    const quantity = unique.get(product.id)!;
    if (product.stockCount < quantity) throw new AppError(`Not enough stock for ${product.title}`, 409);
    return { product, quantity };
  });

  const totalKobo = items.reduce((sum, i) => sum + i.product.priceKobo * i.quantity, 0);
  if (totalKobo > 2_000_000_000) throw new AppError('Order is too large, please contact us');

  for (const item of items) {
    await tx.select().from(products).where(eq(products.id, item.product.id)).for('update');
    const updated = await tx
      .update(products)
      .set({ stockCount: sql`${products.stockCount} - ${item.quantity}` })
      .where(and(eq(products.id, item.product.id), sql`${products.stockCount} >= ${item.quantity}`))
      .returning({ id: products.id });
    if (updated.length === 0) throw new AppError(`Stock just ran out for ${item.product.title}`, 409);
  }

  const [order] = await tx
    .insert(orders)
    .values({ userId, totalKobo, shipping, note })
    .returning();
  await tx.insert(orderItems).values(
    items.map((i) => ({
      orderId: order!.id,
      productId: i.product.id,
      title: i.product.title,
      unitPriceKobo: i.product.priceKobo,
      quantity: i.quantity,
    })),
  );
  return order!;
}

export async function markOrderDelivered(userId: string, id: string) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id));
    if (!order) throw new AppError('Order not found', 404);
    if (order.userId !== userId) throw new AppError('Not authorized', 403);
    if (order.status !== 'shipped') throw new AppError('Order is not in delivery', 409);

    const [updated] = await tx
      .update(orders)
      .set({ status: 'delivered', updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    if (!updated) throw new AppError('Order not found', 404);
    await tx.insert(auditLogs).values({
      actorUserId: userId,
      action: 'order.delivered',
      entityType: 'order',
      entityId: order.id,
      beforeJson: order,
      afterJson: updated,
    });
    return updated;
  });
}

const EXPIRY_MS = 48 * 60 * 60 * 1000;

async function expireStaleOrders(tx: typeof db) {
  const cutoff = new Date(Date.now() - EXPIRY_MS).toISOString();
  const stale = await tx
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, 'pending'), sql`${orders.createdAt} < ${cutoff}`));
  if (stale.length > 0) {
    await tx
      .update(orders)
      .set({ status: 'failed' as const, updatedAt: new Date() })
      .where(and(eq(orders.status, 'pending'), sql`${orders.createdAt} < ${cutoff}`));
  }
}

export const listOrders = async (userId: string) => {
  return db.transaction(async (tx) => {
    await expireStaleOrders(tx);
    const ordersList = await tx.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
    if (ordersList.length === 0) return [];
    const orderIds = ordersList.map((o) => o.id);
    const items = await tx
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        title: orderItems.title,
        unitPriceKobo: orderItems.unitPriceKobo,
        quantity: orderItems.quantity,
        media: products.media,
        brand: products.brand,
      })
      .from(orderItems)
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(inArray(orderItems.orderId, orderIds));
    const byOrder = new Map<string, typeof items>();
    for (const it of items) {
      const arr = byOrder.get(it.orderId) ?? [];
      arr.push(it);
      byOrder.set(it.orderId, arr);
    }
    return ordersList.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
  });
};

export async function getOrder(userId: string, id: string) {
  return db.transaction(async (tx) => {
    await expireStaleOrders(tx);
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, id), eq(orders.userId, userId)));
    if (!order) throw new AppError('Order not found', 404);
    const items = await tx
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        title: orderItems.title,
        unitPriceKobo: orderItems.unitPriceKobo,
        quantity: orderItems.quantity,
        media: products.media,
        brand: products.brand,
      })
      .from(orderItems)
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, id));
    return { order, items };
  });
}

export async function setOrderStatus(
  orderId: string,
  status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'refunded' | 'cancelled' | 'failed',
  actorUserId: string,
) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId));
    if (!order) throw new AppError('Order not found', 404);
    if (order.status === status) return order;

    const terminalReverse = status === 'cancelled' || status === 'refunded';

    if (terminalReverse) {
      const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const line of lines) {
        await tx
          .update(products)
          .set({
            stockCount: sql`${products.stockCount} + ${line.quantity}`,
            soldCount:
              order.status === 'pending'
                ? sql`${products.soldCount}`
                : sql`${products.soldCount} - ${line.quantity}`,
          })
          .where(eq(products.id, line.productId));
      }
    }

    const [updated] = await tx
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
    if (!updated) throw new AppError('Order not found', 404);
    await tx.insert(auditLogs).values({
      actorUserId,
      action: `order.${status}`,
      entityType: 'order',
      entityId: order.id,
      beforeJson: order,
      afterJson: updated,
    });
    return updated;
  });
}
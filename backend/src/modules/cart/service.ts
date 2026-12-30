import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client';
import { cartItems, products } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { logCartQuantityChange } from '../errors/service';
import type { addItem, updateQuantity } from './schemas';

const owned = (userId: string) => eq(cartItems.userId, userId);

export async function listCart(userId: string) {
  const rows = await db
    .select({
      id: cartItems.id,
      productId: cartItems.productId,
      quantity: cartItems.quantity,
      product: products,
    })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(and(owned(userId), eq(products.isActive, true)))
    .orderBy(cartItems.createdAt);
  return { items: rows.filter((row) => row.product.deletedAt === null) };
}

export async function addToCart(userId: string, input: z.infer<typeof addItem>) {
  return db.transaction(async (tx) => {
    const [product] = await tx
      .select()
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.isActive, true)));
    if (!product) throw new AppError('Product not found', 404);

    const quantity = Math.min(input.quantity, product.stockCount, 99);
    if (quantity <= 0) throw new AppError('Out of stock', 409);

    const [created] = await tx
      .insert(cartItems)
      .values({ userId, productId: input.productId, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: {
          quantity: sql`GREATEST(cart_items.quantity, ${quantity})`,
          updatedAt: new Date(),
        },
      })
      .returning();
    return created;
  });
}

export async function updateCartItem(userId: string, id: string, input: z.infer<typeof updateQuantity>) {
  if (input.quantity === 0) {
    const removed = await db.delete(cartItems).where(and(owned(userId), eq(cartItems.id, id))).returning();
    if (!removed.length) throw new AppError('Cart item not found', 404);
    return null;
  }
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ item: cartItems, product: products })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .where(and(owned(userId), eq(cartItems.id, id)));
    if (!row) throw new AppError('Cart item not found', 404);
    if (row.product.stockCount < input.quantity) throw new AppError('Not enough stock', 409);
    const [updated] = await tx
      .update(cartItems)
      .set({ quantity: input.quantity, updatedAt: new Date() })
      .where(and(owned(userId), eq(cartItems.id, id)))
      .returning();
    // Log quantity change (fire-and-forget, never break the site)
    logCartQuantityChange({
      userId,
      productId: row.item.productId,
      cartItemId: id,
      oldValue: row.item.quantity,
      newValue: input.quantity,
      trigger: 'user',
    }).catch(() => {});
    return updated;
  });
}

export async function removeCartItem(userId: string, id: string) {
  const removed = await db.delete(cartItems).where(and(owned(userId), eq(cartItems.id, id))).returning();
  if (!removed.length) throw new AppError('Cart item not found', 404);
}

export async function mergeCart(userId: string, items: { productId: string; quantity: number }[]) {
  for (const item of items) await addToCart(userId, item);
  return listCart(userId);
}
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { products, wishlist } from '../../db/schema';

export async function listWishlist(userId: string) {
  const rows = await db
    .select({ product: products })
    .from(wishlist)
    .innerJoin(products, eq(products.id, wishlist.productId))
    .where(and(eq(wishlist.userId, userId), eq(products.isActive, true)))
    .orderBy(desc(wishlist.createdAt));
  return rows.map((r) => r.product);
}

export async function addWish(userId: string, productId: string) {
  await db.insert(wishlist).values({ userId, productId }).onConflictDoNothing();
}

export async function removeWish(userId: string, productId: string) {
  await db.delete(wishlist).where(and(eq(wishlist.userId, userId), eq(wishlist.productId, productId)));
}

import { and, eq, gt, inArray } from 'drizzle-orm';
import { db } from '../../db/client';
import { orderItems, orders, products } from '../../db/schema';
import { getProfile, listViewed } from '../profile/service';
import { listWishlist } from '../wishlist/service';

export async function recommend(userId: string) {
  const profile = await getProfile(userId);
  const interest = [...(await listViewed(userId)), ...(await listWishlist(userId))];
  const bought = await db
    .select({ id: orderItems.productId })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.userId, userId), inArray(orders.status, ['paid', 'shipped', 'delivered'])));
  const owned = new Set(bought.map((b) => b.id));
  const seenBrands = new Set(interest.map((p) => p.brand));
  const all = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), gt(products.stockCount, 0)));

  const score = (p: (typeof all)[number]) =>
    (profile.favoriteBrands.includes(p.brand) ? 3 : 0) +
    (p.tags.some((t) => profile.favoriteTags.includes(t)) ? 2 : 0) +
    (seenBrands.has(p.brand) ? 1 : 0);

  return all
    .filter((p) => !owned.has(p.id))
    .sort((a, b) => score(b) - score(a) || b.soldCount - a.soldCount)
    .slice(0, 8);
}

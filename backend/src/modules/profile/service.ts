import { and, desc, eq } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../../db/client';
import { addresses, products, profiles, recentlyViewed } from '../../db/schema';
import type { newAddress, updateProfile } from './schemas';

export async function getProfile(userId: string) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const list = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault));
  return {
    phone: profile?.phone ?? '',
    favoriteBrands: profile?.favoriteBrands ?? [],
    favoriteTags: profile?.favoriteTags ?? [],
    addresses: list,
  };
}

export async function saveProfile(userId: string, data: z.infer<typeof updateProfile>) {
  await db
    .insert(profiles)
    .values({ userId, ...data })
    .onConflictDoUpdate({ target: profiles.userId, set: data });
}

export async function addAddress(userId: string, data: z.infer<typeof newAddress>) {
  await db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }
    await tx.insert(addresses).values({ userId, ...data });
  });
}

export async function removeAddress(userId: string, id: string) {
  await db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
}

export async function markViewed(userId: string, productId: string) {
  await db
    .insert(recentlyViewed)
    .values({ userId, productId })
    .onConflictDoUpdate({
      target: [recentlyViewed.userId, recentlyViewed.productId],
      set: { viewedAt: new Date() },
    });
}

export async function listViewed(userId: string) {
  const rows = await db
    .select({ product: products })
    .from(recentlyViewed)
    .innerJoin(products, eq(products.id, recentlyViewed.productId))
    .where(and(eq(recentlyViewed.userId, userId), eq(products.isActive, true)))
    .orderBy(desc(recentlyViewed.viewedAt))
    .limit(8);
  return rows.map((r) => r.product);
}

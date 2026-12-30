import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { profiles, user } from '../../db/schema';

export async function updateName(id: string, name: string) {
  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, id));
}

export async function getPreferences(userId: string) {
  const [row] = await db
    .select({ catalogSort: profiles.catalogSort, catalogFilters: profiles.catalogFilters })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  return row ?? { catalogSort: 'newest', catalogFilters: {} };
}

export async function updatePreferences(userId: string, catalogSort?: string, catalogFilters?: Record<string, unknown>) {
  if (catalogSort === undefined && catalogFilters === undefined) return;
  const existing = await db
    .select({ id: profiles.userId })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (existing.length) {
    const set: Record<string, unknown> = {};
    if (catalogSort !== undefined) set.catalogSort = catalogSort;
    if (catalogFilters !== undefined) set.catalogFilters = catalogFilters;
    await db.update(profiles).set(set).where(eq(profiles.userId, userId));
  } else {
    await db.insert(profiles).values({
      userId,
      catalogSort: catalogSort ?? 'newest',
      catalogFilters: catalogFilters ?? {},
    });
  }
}

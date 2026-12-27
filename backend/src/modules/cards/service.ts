import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client';
import { savedCards } from '../../db/schema';
import { AppError } from '../../lib/errors';

export const cardInput = z.object({
  holderName: z.string().trim().min(2).max(100),
  brand: z.string().trim().min(2).max(50),
  last4: z.string().trim().min(4).max(4),
  expiry: z.string().trim().min(5).max(10),
  isDefault: z.boolean().default(false),
});

export type SavedCard = {
  id: string;
  holderName: string;
  brand: string;
  last4: string;
  expiry: string;
  isDefault: boolean;
  createdAt: string;
};

export async function listSavedCards(userId: string) {
  const rows = await db
    .select()
    .from(savedCards)
    .where(eq(savedCards.userId, userId))
    .orderBy(desc(savedCards.isDefault), desc(savedCards.createdAt));
  return rows;
}

export async function addSavedCard(userId: string, input: z.infer<typeof cardInput>) {
  if (input.isDefault) {
    await db.update(savedCards).set({ isDefault: false }).where(eq(savedCards.userId, userId));
  }
  const [card] = await db.insert(savedCards).values({ userId, ...input }).returning();
  return card;
}

export async function removeSavedCard(userId: string, id: string) {
  const removed = await db.delete(savedCards).where(and(eq(savedCards.id, id), eq(savedCards.userId, userId))).returning();
  if (!removed.length) throw new AppError('Card not found', 404);
}

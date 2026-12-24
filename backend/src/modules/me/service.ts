import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { user } from '../../db/schema';

export async function updateName(id: string, name: string) {
  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, id));
}

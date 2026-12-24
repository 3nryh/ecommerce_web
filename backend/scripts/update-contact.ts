import { eq, sql } from 'drizzle-orm';
import { db, pool } from '../src/db/client';
import { addresses, orders, profiles, user } from '../src/db/schema';
import { loadSecrets } from '../src/lib/secrets';

async function main() {
  const secret = await loadSecrets();
  const [account] = await db.select({ id: user.id }).from(user).where(eq(user.email, secret.email));
  if (!account) throw new Error('Account not found');

  await db
    .insert(profiles)
    .values({ userId: account.id, phone: secret.phone })
    .onConflictDoUpdate({ target: profiles.userId, set: { phone: secret.phone } });

  const addressesResult = await db
    .update(addresses)
    .set({ phone: secret.phone })
    .where(eq(addresses.userId, account.id));

  const ordersResult = await db
    .update(orders)
    .set({
      shipping: sql`jsonb_set(orders.shipping, '{phone}', ${JSON.stringify(secret.phone)}::jsonb)`,
    })
    .where(eq(orders.userId, account.id));

  const [profile] = await db
    .select({ phone: profiles.phone })
    .from(profiles)
    .where(eq(profiles.userId, account.id));
  if (profile?.phone !== secret.phone) throw new Error('Profile phone verification failed');

  const orderRows = await db.select({ shipping: orders.shipping }).from(orders).where(eq(orders.userId, account.id));
  for (const row of orderRows) {
    const shipping = row.shipping as Record<string, unknown>;
    if (shipping.phone !== secret.phone) throw new Error('Order shipping phone verification failed');
  }

  console.log(
    `Updated profile, ${addressesResult.rowCount} address(es), and ${ordersResult.rowCount} order(s).`,
  );
}

await main().finally(() => pool.end());
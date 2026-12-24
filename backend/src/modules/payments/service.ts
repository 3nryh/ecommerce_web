import { randomUUID } from 'node:crypto';
import { and, eq, gte, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { orderItems, orders, payments as table, products, user } from '../../db/schema';
import { env } from '../../env';
import { sendEmail } from '../../lib/email';
import { AppError } from '../../lib/errors';
import { log } from '../../lib/logger';
import { payments } from '../../lib/payments';

export async function startPayment(userId: string, email: string, orderId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  if (!order) throw new AppError('Order not found', 404);
  if (order.status !== 'pending') throw new AppError('This order cannot be paid', 409);

  const reference = `hb_${randomUUID()}`;
  await db.insert(table).values({
    orderId,
    provider: payments.name,
    providerReference: reference,
    amountKobo: order.totalKobo,
  });
  const url = await payments.initialize({ reference, email, amountKobo: order.totalKobo });
  return { url, reference };
}

export async function findPayment(reference: string) {
  const [row] = await db
    .select({ payment: table, userId: orders.userId })
    .from(table)
    .innerJoin(orders, eq(orders.id, table.orderId))
    .where(eq(table.providerReference, reference));
  return row;
}

// Safe to call many times: only the first successful call changes anything
export async function settle(reference: string) {
  const row = await findPayment(reference);
  if (!row) throw new AppError('Payment not found', 404);
  const { payment } = row;
  const done = { status: 'succeeded' as const, orderId: payment.orderId };
  if (payment.status === 'succeeded') return done;
  if (payment.provider !== payments.name) throw new AppError('Payment provider changed', 409);

  const result = await payments.verify(reference, payment.amountKobo);
  if (result.status !== 'succeeded') return { status: result.status, orderId: payment.orderId };
  if (result.amountKobo !== payment.amountKobo) throw new AppError('Amount mismatch', 409);

  const outcome = await db.transaction(async (tx) => {
    const claimed = await tx
      .update(table)
      .set({ status: 'succeeded' })
      .where(and(eq(table.id, payment.id), ne(table.status, 'succeeded')))
      .returning();
    if (!claimed.length) return null;

    const [order] = await tx
      .update(orders)
      .set({ status: 'paid' })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, 'pending')))
      .returning();
    if (!order) return { problems: ['Order was not pending (possible double payment)'] };

    const problems: string[] = [];
    const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    for (const l of lines) {
      const updated = await tx
        .update(products)
        .set({
          stock: sql`${products.stock} - ${l.quantity}`,
          soldCount: sql`${products.soldCount} + ${l.quantity}`,
        })
        .where(and(eq(products.id, l.productId), gte(products.stock, l.quantity)))
        .returning({ id: products.id });
      if (!updated.length) problems.push(`Out of stock: ${l.name} x${l.quantity}`);
    }
    return { problems };
  });

  if (outcome) await notify(row.userId, payment.orderId, payment.amountKobo, outcome.problems);
  return done;
}

async function notify(userId: string, orderId: string, amountKobo: number, problems: string[]) {
  const [buyer] = await db.select().from(user).where(eq(user.id, userId));
  const summary = `Order ${orderId}\nAmount: NGN ${(amountKobo / 100).toLocaleString('en-NG')}`;
  try {
    if (buyer) await sendEmail(buyer.email, 'Your HBstudio receipt', `${summary}\nThank you.`);
    if (env.ADMIN_EMAIL) {
      const warning = problems.length ? `\nACTION NEEDED:\n${problems.join('\n')}` : '';
      await sendEmail(env.ADMIN_EMAIL, 'New HBstudio payment', summary + warning);
    }
    if (problems.length) log.error(`Order ${orderId}: ${problems.join('; ')}`);
  } catch (error) {
    // the payment is already saved; an email failure must not undo it
    log.error(`Receipt email failed for ${orderId}: ${String(error)}`);
  }
}

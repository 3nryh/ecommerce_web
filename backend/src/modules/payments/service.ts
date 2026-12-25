import { randomUUID } from 'node:crypto';
import { and, eq, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { orderItems, orders, payments as table, products, user } from '../../db/schema';
import { env } from '../../env';
import { sendEmail } from '../../lib/email';
import { AppError } from '../../lib/errors';
import { log } from '../../lib/logger';
import { payments } from '../../lib/payments';

export async function startPayment(
  userId: string,
  email: string,
  orderId: string,
  idempotencyKey?: string,
) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  if (!order) throw new AppError('Order not found', 404);
  if (order.status !== 'pending') throw new AppError('This order cannot be paid', 409);

  const reference = `hb_${randomUUID()}`;
  const [payment] = await db
    .insert(table)
    .values({
      orderId,
      provider: payments.name,
      reference,
      idempotencyKey,
      amountKobo: order.totalKobo,
    })
    .returning();
  const url = await payments.initialize({ reference, email, amountKobo: order.totalKobo });
  return { url, reference, paymentId: payment.id };
}

export async function findPayment(reference: string) {
  const [row] = await db
    .select({ payment: table, userId: orders.userId })
    .from(table)
    .innerJoin(orders, eq(orders.id, table.orderId))
    .where(eq(table.reference, reference));
  return row;
}

export async function settle(reference: string, rawPayload?: unknown) {
  const row = await findPayment(reference);
  if (!row) throw new AppError('Payment not found', 404);
  const { payment, userId } = row;
  if (payment.status === 'succeeded') return { status: 'succeeded' as const, orderId: payment.orderId };
  if (payment.provider !== payments.name) throw new AppError('Payment provider changed', 409);

  const result = await payments.verify(reference, payment.amountKobo);
  if (result.status === 'pending') return { status: 'pending' as const, orderId: payment.orderId };
  if (result.status !== 'succeeded') {
    await db.update(table).set({ status: 'failed', updatedAt: new Date() }).where(eq(table.id, payment.id));
    return { status: 'failed' as const, orderId: payment.orderId };
  }
  if (result.amountKobo !== payment.amountKobo) throw new AppError('Amount mismatch', 409);

  const outcome = await db.transaction(async (tx) => {
    const claimed = await tx
      .update(table)
      .set({ status: 'succeeded', rawWebhookPayload: rawPayload ?? null, updatedAt: new Date() })
      .where(and(eq(table.id, payment.id), ne(table.status, 'succeeded')))
      .returning({ id: table.id });
    if (!claimed.length) return null;

    const [order] = await tx
      .update(orders)
      .set({ status: 'paid', paidAt: new Date(), paymentReference: reference, updatedAt: new Date() })
      .where(and(eq(orders.id, payment.orderId), eq(orders.status, 'pending')))
      .returning();
    if (!order) return { problems: ['Order was not pending (possible double payment)'] };

    const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    for (const line of lines) {
      await tx
        .update(products)
        .set({ soldCount: sql`${products.soldCount} + ${line.quantity}` })
        .where(eq(products.id, line.productId));
    }
    return { problems: [] as string[], order };
  });

  if (!outcome) return { status: 'succeeded' as const, orderId: payment.orderId };
  if (outcome.problems.length) log.error(`Order ${payment.orderId}: ${outcome.problems.join('; ')}`);
  await notify(userId, payment.orderId, payment.amountKobo, outcome.problems);
  return { status: 'succeeded' as const, orderId: payment.orderId };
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
    log.error(`Receipt email failed for ${orderId}: ${String(error)}`);
  }
}
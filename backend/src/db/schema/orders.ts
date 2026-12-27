import { jsonb, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { products } from './catalog';

const stamps = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id),
  status: text('status', {
    enum: ['pending', 'paid', 'shipped', 'delivered', 'refunded', 'cancelled', 'failed'],
  })
    .notNull()
    .default('pending'),
  totalKobo: integer('total_kobo').notNull(),
  shipping: jsonb('shipping').notNull(),
  note: text('note'),
  paymentReference: text('payment_reference'),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  ...stamps(),
});

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id),
  title: text('title').notNull(),
  unitPriceKobo: integer('unit_price_kobo').notNull(),
  quantity: integer('quantity').notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id),
  provider: text('provider').notNull(),
  reference: text('reference').notNull().unique(),
  idempotencyKey: text('idempotency_key').unique(),
  amountKobo: integer('amount_kobo').notNull(),
  status: text('status', { enum: ['pending', 'succeeded', 'failed'] })
    .notNull()
    .default('pending'),
  rawWebhookPayload: jsonb('raw_webhook_payload'),
  ...stamps(),
});
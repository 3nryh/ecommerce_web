import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const errorLogs = pgTable('error_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  fingerprint: text('fingerprint').notNull(),
  source: text('source').notNull().default('frontend'), // 'frontend' | 'backend' | 'webhook'
  page: text('page'),
  action: text('action'),
  errorMessage: text('error_message').notNull(),
  statusCode: integer('status_code'),
  device: text('device'),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  count: integer('count').notNull().default(1),
  resolved: boolean('resolved').notNull().default(false),
  resolvedBy: text('resolved_by'),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  meta: jsonb('meta'),
});

export const cartQuantityLogs = pgTable('cart_quantity_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  productId: text('product_id'),
  cartItemId: text('cart_item_id'),
  oldValue: integer('old_value').notNull(),
  newValue: integer('new_value').notNull(),
  trigger: text('trigger').notNull(), // 'user' | 'merge' | 'sync' | 'api'
  createdAt: createdAt(),
});

import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { products } from './catalog';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  message: text('message').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  productId: text('product_id').references(() => products.id, { onDelete: 'set null' }),
  productTitle: text('product_title'),
  productSlug: text('product_slug'),
  productImage: text('product_image'),
  productPrice: text('product_price'),
  adminReply: text('admin_reply'),
  repliedAt: timestamp('replied_at', { withTimezone: true }),
  status: text('status').notNull().default('open'),
  createdAt: createdAt(),
});

export const messageReplies = pgTable('message_replies', {
  id: uuid('id').primaryKey().defaultRandom(),
  messageId: uuid('message_id').notNull().references(() => contactMessages.id, { onDelete: 'cascade' }),
  senderRole: text('sender_role').notNull(), // 'user' | 'admin'
  body: text('body').notNull(),
  createdAt: createdAt(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorUserId: text('actor_user_id').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  beforeJson: jsonb('before_json'),
  afterJson: jsonb('after_json'),
  meta: jsonb('meta'),
  createdAt: createdAt(),
});
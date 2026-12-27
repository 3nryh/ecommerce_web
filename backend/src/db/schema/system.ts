import { boolean, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  message: text('message').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  productId: text('product_id'),
  productTitle: text('product_title'),
  productSlug: text('product_slug'),
  productImage: text('product_image'),
  productPrice: text('product_price'),
  adminReply: text('admin_reply'),
  repliedAt: timestamp('replied_at', { withTimezone: true }),
  userHasRead: boolean('user_has_read').notNull().default(true),
  deletedByUser: boolean('deleted_by_user').notNull().default(false),
  deletedByAdmin: boolean('deleted_by_admin').notNull().default(false),
  status: text('status').notNull().default('open'),
  createdAt: createdAt(),
});

export const messageReplies = pgTable('message_replies', {
  id: uuid('id').primaryKey().defaultRandom(),
  messageId: uuid('message_id').notNull().references(() => contactMessages.id, { onDelete: 'cascade' }),
  senderRole: text('sender_role').notNull(), // 'user' | 'admin'
  body: text('body').notNull(),
  isRead: boolean('is_read').notNull().default(false),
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
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const visitorEvents = pgTable('visitor_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  visitorId: text('visitor_id').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(), // 'visit', 'add_to_cart', 'wishlist_save', 'paid_order'
  metadata: text('metadata'),
  createdAt: createdAt(),
});

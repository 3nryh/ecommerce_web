import { boolean, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';

const userId = () => text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' });
const now = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const savedCards = pgTable('saved_cards', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: userId(),
  holderName: text('holder_name').notNull(),
  brand: text('brand').notNull(),
  last4: text('last4').notNull(),
  expiry: text('expiry').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: now('created_at'),
});

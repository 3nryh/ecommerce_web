import { boolean, jsonb, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { products } from './catalog';

const userId = () => text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' });
const productId = () =>
  uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' });
const now = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const profiles = pgTable('profiles', {
  userId: userId().primaryKey(),
  phone: text('phone'),
  avatarUrl: text('avatar_url'),
  favoriteBrands: text('favorite_brands').array().notNull().default([]),
  favoriteTags: text('favorite_tags').array().notNull().default([]),
  catalogSort: text('catalog_sort').notNull().default('newest'),
  catalogFilters: jsonb('catalog_filters').notNull().default({}),
});

export const addresses = pgTable('addresses', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: userId(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  line: text('line').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
});

export const wishlist = pgTable(
  'wishlist',
  { userId: userId(), productId: productId(), createdAt: now('created_at') },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

export const recentlyViewed = pgTable(
  'recently_viewed',
  { userId: userId(), productId: productId(), viewedAt: now('viewed_at') },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

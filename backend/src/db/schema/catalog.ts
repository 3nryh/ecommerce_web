import { boolean, integer, pgTable, real, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  brand: text('brand').notNull(),
  tags: text('tags').array().notNull().default([]),
  priceKobo: integer('price_kobo').notNull(),
  originalPriceKobo: integer('original_price_kobo'),
  description: text('description').notNull().default(''),
  stock: integer('stock').notNull().default(0),
  featured: boolean('featured').notNull().default(false),
  active: boolean('active').notNull().default(true),
  rating: real('rating').notNull().default(0),
  soldCount: integer('sold_count').notNull().default(0),
  images: text('images').array().notNull().default([]),
  videos: text('videos').array().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

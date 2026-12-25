import {
  and,
  asc,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../../db/client';
import { collections, products } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { offset } from '../../lib/pagination';
import type { listQuery } from './schemas';

const order = {
  newest: desc(products.createdAt),
  'price-asc': asc(products.priceKobo),
  'price-desc': desc(products.priceKobo),
  'top-rated': desc(products.ratingAvg),
  'top-sold': desc(products.soldCount),
};

const visible = and(eq(products.isActive, true), sql`${products.deletedAt} is null`);

export async function listCollections() {
  return db
    .select()
    .from(collections)
    .where(and(eq(collections.isActive, true), sql`${collections.deletedAt} is null`))
    .orderBy(asc(collections.sortOrder), asc(collections.name));
}

export async function listProducts(f: z.infer<typeof listQuery>) {
  const conditions = [
    visible,
    f.q ? or(ilike(products.title, `%${f.q}%`), ilike(products.brand, `%${f.q}%`)) : undefined,
    f.brand ? eq(products.brand, f.brand) : undefined,
    f.tag
      ? sql`${products.tags} @> ${JSON.stringify([f.tag])}::jsonb`
      : undefined,
    f.collection
      ? exists(
          db.select().from(collections).where(
            and(
              eq(collections.id, products.collectionId),
              eq(collections.slug, f.collection),
              eq(collections.isActive, true),
            ),
          ),
        )
      : undefined,
    f.minKobo !== undefined ? gte(products.priceKobo, f.minKobo) : undefined,
    f.maxKobo !== undefined ? lte(products.priceKobo, f.maxKobo) : undefined,
  ].filter(Boolean);

  const where = and(...conditions);
  const items = await db
    .select()
    .from(products)
    .where(where)
    .orderBy(order[f.sort], asc(products.id))
    .limit(f.limit)
    .offset(offset(f.page, f.limit));
  const total = await db.$count(products, where);
  return { items, total, page: f.page, pages: Math.ceil(total / f.limit) };
}

export async function getFacets() {
  const rows = await db
    .select({ brand: products.brand, tags: products.tags })
    .from(products)
    .where(visible);
  const collections = await listCollections();
  return {
    brands: [...new Set(rows.map((r) => r.brand))].sort(),
    tags: [...new Set(rows.flatMap((r) => r.tags as string[]))].sort(),
    collections: collections.map((c) => ({ slug: c.slug, name: c.name })),
  };
}

export async function getProduct(slug: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), visible));
  if (!product) throw new AppError('Product not found', 404);
  const relatedWhere = product.collectionId
      ? and(
          or(eq(products.collectionId, product.collectionId), eq(products.brand, product.brand)),
          ne(products.id, product.id),
          visible,
        )
      : and(eq(products.brand, product.brand), ne(products.id, product.id), visible);
  const related = await db
    .select()
    .from(products)
    .where(relatedWhere)
    .limit(4);
  return { product, related };
}

export async function findBrowseable(ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select()
    .from(products)
    .where(and(inArray(products.id, ids), visible));
}
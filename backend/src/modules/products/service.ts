import { and, arrayContains, asc, desc, eq, gte, ilike, lte, ne, or } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from '../../db/client';
import { products } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { offset } from '../../lib/pagination';
import type { listQuery } from './schemas';

const order = {
  newest: desc(products.createdAt),
  'price-asc': asc(products.priceKobo),
  'price-desc': desc(products.priceKobo),
  popular: desc(products.soldCount),
};

export async function listProducts(f: z.infer<typeof listQuery>) {
  const where = and(
    eq(products.active, true),
    f.q ? or(ilike(products.name, `%${f.q}%`), ilike(products.brand, `%${f.q}%`)) : undefined,
    f.brand ? eq(products.brand, f.brand) : undefined,
    f.tag ? arrayContains(products.tags, [f.tag]) : undefined,
    f.minKobo !== undefined ? gte(products.priceKobo, f.minKobo) : undefined,
    f.maxKobo !== undefined ? lte(products.priceKobo, f.maxKobo) : undefined,
  );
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
    .where(eq(products.active, true));
  return {
    brands: [...new Set(rows.map((r) => r.brand))].sort(),
    tags: [...new Set(rows.flatMap((r) => r.tags))].sort(),
  };
}

export async function getProduct(slug: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.active, true)));
  if (!product) throw new AppError('Product not found', 404);
  const related = await db
    .select()
    .from(products)
    .where(and(eq(products.brand, product.brand), ne(products.id, product.id), eq(products.active, true)))
    .limit(4);
  return { product, related };
}

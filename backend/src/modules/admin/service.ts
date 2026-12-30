import { asc, and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client';
import { account, auditLogs, collections, contactMessages, messageReplies, orderItems, orders, products, session, user, visitorEvents } from '../../db/schema';
import { cartItems, wishlist } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { logAudit } from '../../lib/audit';
import { setOrderStatus } from '../orders/service';
import {
  collectionInput,
  stockInput,
  updateCollectionInput,
  updateProductInput,
  productInput,
} from './schemas';

type ProductInput = z.infer<typeof productInput>;
type UpdateProductInput = z.infer<typeof updateProductInput>;
type CollectionInput = z.infer<typeof collectionInput>;
type UpdateCollectionInput = z.infer<typeof updateCollectionInput>;
type StockInput = z.infer<typeof stockInput>;

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

async function uniqueProductSlug(base: string, ignoreId?: string) {
  for (let i = 1; i < 100; i += 1) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    if (!existing || (ignoreId && existing.id === ignoreId)) return slug;
  }
  throw new AppError('Could not create a unique slug', 409);
}

async function uniqueCollectionSlug(base: string, ignoreId?: string) {
  for (let i = 1; i < 100; i += 1) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const [existing] = await db
      .select({ id: collections.id })
      .from(collections)
      .where(eq(collections.slug, slug))
      .limit(1);
    if (!existing || (ignoreId && existing.id === ignoreId)) return slug;
  }
  throw new AppError('Could not create a unique slug', 409);
}

export const listAdminProducts = async (opts?: { limit?: number; offset?: number; q?: string; collectionId?: string; status?: string }) => {
  const showDeleted = opts?.status === 'deleted';
  const where = and(
    showDeleted ? sql`${products.deletedAt} is not null` : isNull(products.deletedAt),
    opts?.q ? or(ilike(products.title, `%${opts.q}%`), ilike(products.brand, `%${opts.q}%`)) : undefined,
    opts?.collectionId ? eq(products.collectionId, opts.collectionId) : undefined,
    !showDeleted && opts?.status === 'active' ? eq(products.isActive, true) : !showDeleted && opts?.status === 'inactive' ? eq(products.isActive, false) : undefined,
  );
  const [rows, [{ count }]] = await Promise.all([
    db.select().from(products).where(where).orderBy(desc(products.createdAt)).limit(opts?.limit ?? 1000).offset(opts?.offset ?? 0),
    db.select({ count: sql<number>`count(*)` }).from(products).where(where),
  ]);

  // Stats across ALL products (not just current page/filter)
  const [allCount, activeCount, lowStockCount, outOfStockCount, deletedCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(products),
    db.select({ count: sql<number>`count(*)` }).from(products).where(and(isNull(products.deletedAt), eq(products.isActive, true))),
    db.select({ count: sql<number>`count(*)` }).from(products).where(and(isNull(products.deletedAt), sql`${products.stockCount} > 0 and ${products.stockCount} <= 5`)),
    db.select({ count: sql<number>`count(*)` }).from(products).where(and(isNull(products.deletedAt), eq(products.stockCount, 0))),
    db.select({ count: sql<number>`count(*)` }).from(products).where(sql`${products.deletedAt} is not null`),
  ]);

  return {
    products: rows,
    total: Number(count),
    stats: {
      all: Number(allCount[0]?.count ?? 0),
      active: Number(activeCount[0]?.count ?? 0),
      lowStock: Number(lowStockCount[0]?.count ?? 0),
      outOfStock: Number(outOfStockCount[0]?.count ?? 0),
      deleted: Number(deletedCount[0]?.count ?? 0),
    },
  };
};

export const getOverview = async (range?: string) => {
  // Determine date filter
  let dateFilter: string | null = null;
  const now = new Date();
  if (range === '7d') {
    const d = new Date(now); d.setDate(d.getDate() - 7); dateFilter = d.toISOString();
  } else if (range === '30d') {
    const d = new Date(now); d.setDate(d.getDate() - 30); dateFilter = d.toISOString();
  } else if (range === '12m') {
    const d = new Date(now); d.setMonth(d.getMonth() - 12); dateFilter = d.toISOString();
  }

  const dateWhere = dateFilter ? sql`${orders.createdAt} >= ${dateFilter}` : sql`true`;

  let totalSalesKobo = 0;
  let paidOrderCount = 0;
  let deliveredCount = 0;
  let pendingCount = 0;
  let inDeliveryCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let unreadMessages = 0;
  let memberCount = 0;
  let productCount = 0;

  // Revenue + paid orders
  try {
    const [sales] = await db
      .select({ total: sql<number>`coalesce(sum(${orders.totalKobo}), 0)`, count: sql<number>`count(*)` })
      .from(orders)
      .where(sql`${orders.status} in ('paid', 'shipped', 'delivered') and ${dateWhere}`);
    totalSalesKobo = Number(sales?.total ?? 0);
    paidOrderCount = Number(sales?.count ?? 0);
  } catch { /* ignore */ }

  // Delivered orders
  try {
    const [del] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(sql`${orders.status} = 'delivered' and ${dateWhere}`);
    deliveredCount = Number(del?.count ?? 0);
  } catch { /* ignore */ }

  // Pending + in delivery counts
  try {
    const [pending] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(sql`${orders.status} = 'pending' and ${dateWhere}`);
    pendingCount = Number(pending?.count ?? 0);
    const [inDel] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(sql`${orders.status} = 'shipped' and ${dateWhere}`);
    inDeliveryCount = Number(inDel?.count ?? 0);
  } catch { /* ignore */ }

  // Low stock + out of stock
  try {
    const [low] = await db.select({ count: sql<number>`count(*)` }).from(products).where(sql`${products.stockCount} > 0 and ${products.stockCount} <= 5 and ${products.deletedAt} is null`);
    lowStockCount = Number(low?.count ?? 0);
    const [out] = await db.select({ count: sql<number>`count(*)` }).from(products).where(sql`${products.stockCount} = 0 and ${products.deletedAt} is null`);
    outOfStockCount = Number(out?.count ?? 0);
  } catch { /* ignore */ }

  // Unread messages
  try {
    const [unread] = await db.select({ count: sql<number>`count(*)` }).from(contactMessages).where(sql`${contactMessages.status} = 'new'`);
    unreadMessages = Number(unread?.count ?? 0);
  } catch { /* ignore */ }

  // Members count
  try {
    const [members] = await db.select({ count: sql<number>`count(*)` }).from(user);
    memberCount = Number(members?.count ?? 0);
  } catch { /* ignore */ }

  // Products count (exclude deleted)
  try {
    const [prods] = await db.select({ count: sql<number>`count(*)` }).from(products).where(sql`${products.deletedAt} is null`);
    productCount = Number(prods?.count ?? 0);
  } catch { /* ignore */ }

  // Funnel data (visitor-based, monotonic, measured from tracking began)
  const funnel = { visitors: 0, addedToCartOrWishlist: 0, paidOrders: 0, olderPaidOrders: 0, cartCount: 0, wishlistCount: 0, loggedInCount: 0 };
  let trackingSince = '2026-12-30';
  try {
    const [firstEvent] = await db.select({ createdAt: visitorEvents.createdAt }).from(visitorEvents).orderBy(visitorEvents.createdAt).limit(1);
    if (firstEvent?.createdAt) trackingSince = new Date(firstEvent.createdAt).toISOString().slice(0, 10);
    const since = sql`${visitorEvents.createdAt} >= ${new Date(`${trackingSince}T00:00:00Z`)}`;
    // Unique visitors since tracking began
    const [v] = await db.select({ count: sql<number>`count(distinct ${visitorEvents.visitorId})` }).from(visitorEvents).where(sql`${visitorEvents.eventType} = 'visit' and ${since}`);
    funnel.visitors = Number(v?.count ?? 0);
    // Unique visitors who added to cart or wishlist (subset of visitors)
    const [c] = await db.select({ count: sql<number>`count(distinct ${visitorEvents.visitorId})` }).from(visitorEvents).where(sql`${visitorEvents.eventType} in ('add_to_cart', 'wishlist_save') and ${since}`);
    const rawAdded = Number(c?.count ?? 0);
    // Paid orders placed by tracked visitors since tracking began
    const [p] = await db
      .select({ count: sql<number>`count(distinct ${visitorEvents.visitorId})` })
      .from(visitorEvents)
      .innerJoin(orders, sql`${orders.userId} = ${visitorEvents.userId}`)
      .where(sql`${visitorEvents.userId} is not null and ${visitorEvents.eventType} = 'visit' and ${orders.status} in ('paid', 'shipped', 'delivered') and ${orders.createdAt} >= ${new Date(`${trackingSince}T00:00:00Z`)} and ${since}`);
    const paidVisitors = Number(p?.count ?? 0);
    // Monotonic: never let a later stage exceed an earlier one
    funnel.visitors = Math.max(funnel.visitors, 0);
    funnel.addedToCartOrWishlist = Math.min(Math.max(rawAdded, paidVisitors), funnel.visitors);
    funnel.paidOrders = Math.min(paidVisitors, funnel.addedToCartOrWishlist);
    // Paid orders placed before tracking began (reported separately, not mixed in)
    const [old] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(sql`${orders.status} in ('paid', 'shipped', 'delivered') and ${orders.createdAt} < ${new Date(`${trackingSince}T00:00:00Z`)}`);
    funnel.olderPaidOrders = Number(old?.count ?? 0);
    // Cart count
    const [cc] = await db.select({ count: sql<number>`count(*)` }).from(cartItems);
    funnel.cartCount = Number(cc?.count ?? 0);
    // Wishlist count
    const [wc] = await db.select({ count: sql<number>`count(*)` }).from(wishlist);
    funnel.wishlistCount = Number(wc?.count ?? 0);
    // Logged in users (members)
    const [lc] = await db.select({ count: sql<number>`count(*)` }).from(user);
    funnel.loggedInCount = Number(lc?.count ?? 0);
  } catch { /* ignore */ }
  let revenueOverTime: { label: string; revenue: number }[] = [];
  try {
    const bucket = range === '7d' || range === '30d' ? sql`date_trunc('day', ${orders.createdAt})` : sql`date_trunc('month', ${orders.createdAt})`;
    const rows = await db
      .select({ bucket: sql<string>`${bucket}`, total: sql<number>`coalesce(sum(${orders.totalKobo}), 0)` })
      .from(orders)
      .where(sql`${orders.status} in ('paid', 'shipped', 'delivered') and ${dateWhere}`)
      .groupBy(sql`${bucket}`)
      .orderBy(sql`${bucket}`);
    revenueOverTime = rows.map((r) => ({
      label: new Date(r.bucket).toLocaleDateString('en-NG', range === '7d' || range === '30d' ? { month: 'short', day: 'numeric' } : { month: 'short', year: '2-digit' }),
      revenue: Number(r.total),
    }));
  } catch { /* ignore */ }

  // Order status breakdown (for donut chart)
  let statusBreakdown: { status: string; count: number }[] = [];
  try {
    const rows = await db
      .select({ status: orders.status, count: sql<number>`count(*)` })
      .from(orders)
      .where(dateWhere)
      .groupBy(orders.status);
    statusBreakdown = rows.map((r) => ({ status: r.status, count: Number(r.count) }));
  } catch { /* ignore */ }

  // Top 5 selling products from paid orders
  let topProducts: { title: string; sold: number; revenue: number }[] = [];
  try {
    const rows = await db
      .select({ id: products.id, title: products.title, sold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`, revenue: sql<number>`coalesce(sum(${orderItems.unitPriceKobo} * ${orderItems.quantity}), 0)` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(sql`${orders.status} in ('paid', 'shipped', 'delivered') and ${dateWhere}`)
      .groupBy(products.id, products.title)
      .orderBy(desc(sql`sum(${orderItems.quantity})`))
      .limit(5);
    topProducts = rows.map((r) => ({ id: r.id, title: r.title, sold: Number(r.sold), revenue: Number(r.revenue) }));
  } catch { /* ignore */ }

  // Recent 5 orders
  let recentOrders: Record<string, unknown>[] = [];
  try {
    recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5);
  } catch { /* ignore */ }

  // Low stock products (top 5)
  let lowStockProducts: Record<string, unknown>[] = [];
  try {
    lowStockProducts = await db.select().from(products).where(sql`${products.stockCount} <= 5 and ${products.deletedAt} is null`).orderBy(products.stockCount).limit(5);
  } catch { /* ignore */ }

  return {
    totalSalesKobo,
    paidOrderCount,
    deliveredCount,
    pendingCount,
    inDeliveryCount,
    lowStockCount,
    outOfStockCount,
    unreadMessages,
    memberCount,
    productCount,
    needsAttention: pendingCount + lowStockCount + outOfStockCount,
    revenueOverTime,
    statusBreakdown,
    topProducts,
    recentOrders,
    lowStockProducts,
    trackingSince,
    funnel,
  };
};

export const createProduct = (actorUserId: string, input: ProductInput) =>
  db.transaction(async (tx) => {
    const slug = await uniqueProductSlug(input.slug ?? slugify(input.title));
    const [created] = await tx
      .insert(products)
      .values({ ...input, slug, collectionId: input.collectionId ?? null })
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'product.create',
      entityType: 'product',
      entityId: created.id,
      afterJson: created,
    });
    return created;
  });

export const updateProduct = (actorUserId: string, id: string, input: UpdateProductInput) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(products).where(eq(products.id, id));
    if (!before) throw new AppError('Product not found', 404);
    const data: Partial<typeof products.$inferInsert> = { ...input, updatedAt: new Date() };
    if (input.slug) data.slug = await uniqueProductSlug(input.slug, id);
    const [updated] = await tx.update(products).set(data).where(eq(products.id, id)).returning();
    await logAudit(tx, {
      actorUserId,
      action: 'product.update',
      entityType: 'product',
      entityId: id,
      beforeJson: before,
      afterJson: updated,
    });
    return updated;
  });

export const restoreProduct = (actorUserId: string, id: string) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(products).where(eq(products.id, id));
    if (!before) throw new AppError('Product not found', 404);
    const [updated] = await tx
      .update(products)
      .set({ deletedAt: null, isActive: true, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'product.restore',
      entityType: 'product',
      entityId: id,
      beforeJson: before,
      afterJson: updated,
    });
    return updated;
  });

export const softDeleteProduct = (actorUserId: string, id: string) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(products).where(eq(products.id, id));
    if (!before) throw new AppError('Product not found', 404);
    const [updated] = await tx
      .update(products)
      .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'product.delete',
      entityType: 'product',
      entityId: id,
      beforeJson: before,
      afterJson: updated,
    });
    return updated;
  });

export const batchSoftDeleteProducts = async (actorUserId: string, ids: string[]) => {
  const results: { id: string; success: boolean; error?: string }[] = [];
  for (const id of ids) {
    try {
      await softDeleteProduct(actorUserId, id);
      results.push({ id, success: true });
    } catch (err) {
      results.push({ id, success: false, error: err instanceof Error ? err.message : 'Failed' });
    }
  }
  return results;
};

export const adjustStock = (actorUserId: string, id: string, input: StockInput) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(products).where(eq(products.id, id));
    if (!before) throw new AppError('Product not found', 404);
    const [updated] = await tx
      .update(products)
      .set({ stockCount: input.stockCount, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'product.stock',
      entityType: 'product',
      entityId: id,
      beforeJson: before,
      afterJson: updated,
    });
    return updated;
  });

export const listAdminCollections = async () => {
  const allCollections = await db.select().from(collections).where(isNull(collections.deletedAt)).orderBy(desc(collections.sortOrder));
  const productCounts = await db
    .select({ collectionId: products.collectionId, count: sql<number>`count(*)` })
    .from(products)
    .where(isNull(products.deletedAt))
    .groupBy(products.collectionId);
  const countMap = new Map<string, number>();
  for (const r of productCounts) {
    if (r.collectionId) countMap.set(r.collectionId, Number(r.count));
  }
  return allCollections.map((c) => ({ ...c, productCount: countMap.get(c.id) ?? 0 }));
};

export const listPublicCollections = async () => {
  const rows = await db
    .select({
      id: collections.id,
      name: collections.name,
      slug: collections.slug,
      sortOrder: collections.sortOrder,
      productCount: sql<number>`count(${products.id})`,
    })
    .from(collections)
    .leftJoin(products, and(eq(products.collectionId, collections.id), isNull(products.deletedAt)))
    .where(
      and(
        isNull(collections.deletedAt),
        sql`${collections.name} NOT ILIKE '%qa%'`,
      ),
    )
    .groupBy(collections.id, collections.name, collections.slug, collections.sortOrder)
    .having(sql`count(${products.id}) > 0`)
    .orderBy(desc(sql`count(${products.id})`), asc(collections.sortOrder))
    .limit(6);

  const result = await Promise.all(rows.map(async (c) => {
    const [randomProduct] = await db
      .select({ media: products.media })
      .from(products)
      .where(and(eq(products.collectionId, c.id), isNull(products.deletedAt)))
      .orderBy(sql`random()`)
      .limit(1);

    const images = (randomProduct?.media as { images: string[] } | null)?.images ?? [];
    const randomImage = images.length > 0 ? images[Math.floor(Math.random() * images.length)] : null;

    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      productCount: Number(c.productCount),
      image: randomImage,
    };
  }));

  return result;
};

export const createCollection = (actorUserId: string, input: CollectionInput) =>
  db.transaction(async (tx) => {
    const slug = await uniqueCollectionSlug(input.slug ?? slugify(input.name));
    const [created] = await tx
      .insert(collections)
      .values({ ...input, slug })
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'collection.create',
      entityType: 'collection',
      entityId: created.id,
      afterJson: created,
    });
    return created;
  });

export const updateCollection = (actorUserId: string, id: string, input: UpdateCollectionInput) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(collections).where(eq(collections.id, id));
    if (!before) throw new AppError('Collection not found', 404);
    const data: Partial<typeof collections.$inferInsert> = { ...input, updatedAt: new Date() };
    if (input.slug) data.slug = await uniqueCollectionSlug(input.slug, id);
    const [updated] = await tx.update(collections).set(data).where(eq(collections.id, id)).returning();
    await logAudit(tx, {
      actorUserId,
      action: 'collection.update',
      entityType: 'collection',
      entityId: id,
      beforeJson: before,
      afterJson: updated,
    });
    return updated;
  });

export const softDeleteCollection = (actorUserId: string, id: string, reassignTo?: string | null) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(collections).where(eq(collections.id, id));
    if (!before) throw new AppError('Collection not found', 404);

    // Count products in this collection
    const [productCount] = await tx
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(eq(products.collectionId, id));

    const count = Number(productCount?.count ?? 0);
    if (count > 0 && reassignTo === undefined) {
      throw new AppError('Collection has products. Choose a replacement collection.', 400);
    }

    if (count > 0 && reassignTo !== undefined) {
      await tx.update(products).set({ collectionId: reassignTo, updatedAt: new Date() }).where(eq(products.collectionId, id));
    }

    const [updated] = await tx
      .update(collections)
      .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
      .where(eq(collections.id, id))
      .returning();
    await logAudit(tx, {
      actorUserId,
      action: 'collection.delete',
      entityType: 'collection',
      entityId: id,
      beforeJson: before,
      afterJson: { ...updated, reassignedCount: count },
    });
    return { ...updated, reassignedCount: count };
  });

export const listAdminBrands = async () => {
  const rows = await db
    .select({ brand: products.brand, count: sql<number>`count(*)` })
    .from(products)
    .where(isNull(products.deletedAt))
    .groupBy(products.brand);
  return rows
    .filter((r) => r.brand && r.brand.trim() !== '')
    .map((r) => ({ name: r.brand, count: Number(r.count) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export const renameBrand = (actorUserId: string, oldName: string, newName: string) =>
  db.transaction(async (tx) => {
    const [result] = await tx
      .update(products)
      .set({ brand: newName, updatedAt: new Date() })
      .where(and(eq(products.brand, oldName), isNull(products.deletedAt)))
      .returning({ id: products.id });
    await logAudit(tx, {
      actorUserId,
      action: 'brand.rename',
      entityType: 'brand',
      entityId: oldName,
      beforeJson: { name: oldName },
      afterJson: { name: newName },
    });
    return { updated: result ? 1 : 0 };
  });

export const deleteBrand = (actorUserId: string, name: string, reassignTo?: string | null) =>
  db.transaction(async (tx) => {
    if (reassignTo !== undefined && reassignTo !== null) {
      await tx
        .update(products)
        .set({ brand: reassignTo, updatedAt: new Date() })
        .where(and(eq(products.brand, name), isNull(products.deletedAt)));
    } else {
      await tx
        .update(products)
        .set({ brand: '', updatedAt: new Date() })
        .where(and(eq(products.brand, name), isNull(products.deletedAt)));
    }
    await logAudit(tx, {
      actorUserId,
      action: 'brand.delete',
      entityType: 'brand',
      entityId: name,
      afterJson: { reassignedTo: reassignTo ?? null },
    });
    return { ok: true };
  });

export const listAdminTags = async () => {
  const rows = await db.select({ tags: products.tags }).from(products).where(isNull(products.deletedAt));
  const counts = new Map<string, number>();
  for (const row of rows) {
    const tags = (row.tags as string[]) ?? [];
    for (const t of tags) {
      if (t && t.trim() !== '') counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export const renameTag = (actorUserId: string, oldName: string, newName: string) =>
  db.transaction(async (tx) => {
    const rows = await tx.select({ id: products.id, tags: products.tags }).from(products).where(isNull(products.deletedAt));
    for (const row of rows) {
      const tags = (row.tags as string[]) ?? [];
      if (tags.includes(oldName)) {
        const newTags = tags.map((t) => (t === oldName ? newName : t));
        await tx.update(products).set({ tags: newTags, updatedAt: new Date() }).where(eq(products.id, row.id));
      }
    }
    await logAudit(tx, {
      actorUserId,
      action: 'tag.rename',
      entityType: 'tag',
      entityId: oldName,
      beforeJson: { name: oldName },
      afterJson: { name: newName },
    });
    return { ok: true };
  });

export const deleteTag = (actorUserId: string, name: string) =>
  db.transaction(async (tx) => {
    const rows = await tx.select({ id: products.id, tags: products.tags }).from(products).where(isNull(products.deletedAt));
    for (const row of rows) {
      const tags = (row.tags as string[]) ?? [];
      if (tags.includes(name)) {
        const newTags = tags.filter((t) => t !== name);
        await tx.update(products).set({ tags: newTags, updatedAt: new Date() }).where(eq(products.id, row.id));
      }
    }
    await logAudit(tx, {
      actorUserId,
      action: 'tag.delete',
      entityType: 'tag',
      entityId: name,
    });
    return { ok: true };
  });

export const listAuditLogs = (limit = 100) =>
  db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);

export const listAllOrders = async () => {
  await db.transaction(async (tx) => {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const stale = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.status, 'pending'), sql`${orders.createdAt} < ${cutoff}`));
    if (stale.length > 0) {
      await tx
        .update(orders)
        .set({ status: 'failed' as const, updatedAt: new Date() })
        .where(and(eq(orders.status, 'pending'), sql`${orders.createdAt} < ${cutoff}`));
    }
  });
  return db
    .select({
      id: orders.id,
      userId: orders.userId,
      status: orders.status,
      totalKobo: orders.totalKobo,
      shipping: orders.shipping,
      note: orders.note,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
      itemCount: sql<number>`count(${orderItems.id})`,
    })
    .from(orders)
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .groupBy(orders.id)
    .orderBy(desc(orders.createdAt));
};

export const getAdminOrder = async (id: string) => {
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) throw new Error('Order not found');
  const items = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      title: orderItems.title,
      unitPriceKobo: orderItems.unitPriceKobo,
      quantity: orderItems.quantity,
      media: products.media,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, id));
  const [u] = await db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.id, order.userId));
  return { order, items, customer: u ?? null };
};

export const updateOrderStatus = (actorUserId: string, id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'refunded' | 'cancelled' | 'failed') =>
  setOrderStatus(id, status, actorUserId);

export type AdminMessageReply = { id: string; senderRole: 'user' | 'admin'; body: string; createdAt: string };

export type AdminMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  status: string;
  createdAt: string;
  unreadCount: number;
  replies: AdminMessageReply[];
};

// Every message a user ever sent — including follow-ups stored in message_replies —
// is attached to its thread. Orphan replies (no parent thread) are surfaced as their
// own entries so no message is ever dropped from the admin inbox.
export const listMessages = async (): Promise<AdminMessage[]> => {
  const rows = await db
    .select()
    .from(contactMessages)
    .where(eq(contactMessages.deletedByAdmin, false))
    .orderBy(desc(contactMessages.createdAt));
  const replyRows = await db.select().from(messageReplies).orderBy(asc(messageReplies.createdAt));

  const repliesByThread = new Map<string, typeof replyRows>();
  for (const r of replyRows) {
    const arr = repliesByThread.get(r.messageId) ?? [];
    arr.push(r);
    repliesByThread.set(r.messageId, arr);
  }

  const toReply = (r: (typeof replyRows)[number]): AdminMessageReply => ({
    id: r.id,
    senderRole: r.senderRole as 'user' | 'admin',
    body: r.body,
    createdAt: new Date(r.createdAt).toISOString(),
  });

  const result: AdminMessage[] = rows.map((row) => {
    const threadReplies = (repliesByThread.get(row.id) ?? []).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const unreadCount = threadReplies.filter((r) => r.senderRole === 'user' && !r.isRead).length;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      message: row.message,
      userId: row.userId,
      productId: row.productId,
      productTitle: row.productTitle,
      productSlug: row.productSlug,
      productImage: row.productImage,
      productPrice: row.productPrice,
      status: row.status,
      createdAt: new Date(row.createdAt).toISOString(),
      unreadCount,
      replies: threadReplies.map(toReply),
    };
  });

  return result.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
};

export const updateMessageStatus = async (id: string, status: 'new' | 'read') => {
  // Safely ensure is_read column exists (for D1/Postgres compatibility)
  try {
    await db.execute(sql`ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false`);
  } catch {
    // column likely already exists
  }

  return db.transaction(async (tx) => {
    const [message] = await tx
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning();
    if (!message) throw new AppError('Message not found', 404);
    if (status === 'read') {
      await tx
        .execute(sql`UPDATE message_replies SET is_read = true WHERE message_id = ${id} AND sender_role = 'user'`);
    }
    return message;
  });
};

export const closeMessage = async (id: string) => {
  const [message] = await db
    .update(contactMessages)
    .set({ status: 'closed' })
    .where(eq(contactMessages.id, id))
    .returning();
  return message;
};

export const deleteMessage = async (id: string) => {
  const [existing] = await db
    .select()
    .from(contactMessages)
    .where(eq(contactMessages.id, id));
  if (!existing) throw new AppError('Message not found', 404);

  // Soft-delete: mark as deleted by admin
  await db
    .update(contactMessages)
    .set({ deletedByAdmin: true })
    .where(eq(contactMessages.id, id));

  // Only hard-delete if both user and admin have deleted
  if (existing.deletedByUser) {
    await db.delete(contactMessages).where(eq(contactMessages.id, id));
  }

  return { ok: true };
};

export const updateMessageReply = async (messageId: string, actorUserId: string, adminReply: string) => {
  const [existing] = await db.select().from(contactMessages).where(eq(contactMessages.id, messageId));
  if (!existing) throw new AppError('Message not found', 404);
  if (existing.status === 'closed') throw new AppError('This conversation has been closed', 400);
  const [reply] = await db
    .insert(messageReplies)
    .values({ messageId, senderRole: 'admin', body: adminReply })
    .returning();
  if (!reply) throw new AppError('Failed to save reply', 400);
  await db
    .update(contactMessages)
    .set({ status: 'read' })
    .where(eq(contactMessages.id, messageId));
  await logAudit(db, {
    actorUserId,
    action: 'message.reply',
    entityType: 'message',
    entityId: messageId,
    afterJson: { replyId: reply.id, body: adminReply },
  });
  return reply;
};

export const listUsers = async () => {
  const rows = await db.select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status, suspendedUntil: user.suspendedUntil, suspensionReason: user.suspensionReason, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt));
  const now = Date.now();
  return rows.map((u) => {
    if (u.status === 'suspended' && u.suspendedUntil) {
      const exp = new Date(u.suspendedUntil).getTime();
      if (!isNaN(exp) && exp <= now) {
        return { ...u, status: 'active' as const, suspendedUntil: null, suspensionReason: null };
      }
    }
    return u;
  });
};

export const updateUserRole = async (actorUserId: string, targetUserId: string, role: 'customer' | 'admin') => {
  if (targetUserId === actorUserId) throw new AppError('You cannot change your own role', 400);
  const [updated] = await db.update(user).set({ role }).where(eq(user.id, targetUserId)).returning();
  await logAudit(db, { actorUserId, action: 'user.role_change', entityType: 'user', entityId: targetUserId, afterJson: { role } });
  return { ok: true, member: updated };
};

const ensureSuspensionColumns = async () => {
  try {
    await db.execute(sql`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "suspended_until" timestamp with time zone`);
    await db.execute(sql`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "suspension_reason" text`);
  } catch {
    // columns may already exist; migrations handle the rest
  }
};

type SuspendInput = {
  suspendedUntil?: string | null | undefined;
  suspensionReason?: string | null | undefined;
  duration?: '24h' | '3d' | '7d' | '30d' | 'indefinite';
  reason?: string;
  unsuspend?: boolean;
};

const durationToUntil = (duration: '24h' | '3d' | '7d' | '30d' | 'indefinite') => {
  if (duration === 'indefinite') return { suspendedUntil: null as string | null, indefinite: true };
  const now = Date.now();
  const mult = { '24h': 24, '3d': 72, '7d': 168, '30d': 720 }[duration] ?? 24;
  return { suspendedUntil: new Date(now + mult * 60 * 60 * 1000).toISOString(), indefinite: false };
};

const suspendBlock = (u: { status?: string; suspendedUntil?: Date | string | null }) => {
  if (u.status !== 'suspended') return null;
  if (!u.suspendedUntil) return 'indefinite';
  const exp = new Date(u.suspendedUntil).getTime();
  if (isNaN(exp)) return 'indefinite';
  return exp <= Date.now() ? 'expired' : exp;
};

export const sendMemberMessage = async (actorUserId: string, targetUserId: string, body: string) => {
  const [target] = await db.select().from(user).where(eq(user.id, targetUserId));
  if (!target) throw new AppError('Member not found', 404);
  let [thread] = await db
    .select()
    .from(contactMessages)
    .where(and(eq(contactMessages.userId, targetUserId), eq(contactMessages.deletedByAdmin, false)))
    .orderBy(desc(contactMessages.createdAt))
    .limit(1);
  if (!thread) {
    [thread] = await db.insert(contactMessages).values({
      name: target.name,
      email: target.email,
      message: body,
      userId: targetUserId,
      status: 'open',
      userHasRead: false,
    }).returning();
  } else {
    await db.update(contactMessages).set({ status: 'open', userHasRead: false }).where(eq(contactMessages.id, thread.id));
  }
  const [reply] = await db.insert(messageReplies).values({ messageId: thread.id, senderRole: 'admin', body, isRead: false }).returning();
  await logAudit(db, { actorUserId, action: 'message.admin_dm', entityType: 'message', entityId: thread.id, afterJson: { replyId: reply.id, body, targetUserId } });
  return { threadId: thread.id, reply };
};

export const suspendMember = async (actorUserId: string, targetUserId: string, input: SuspendInput) => {
  await ensureSuspensionColumns();
  if (targetUserId === actorUserId) throw new AppError('You cannot suspend your own account', 400);
  const [target] = await db.select().from(user).where(eq(user.id, targetUserId));
  if (!target) throw new AppError('Member not found', 404);

  // Explicit unsuspend request lifts any suspension.
  if (input.unsuspend === true || input.suspendedUntil === null) {
    await db.update(user).set({ status: 'active', suspendedUntil: null, suspensionReason: null, updatedAt: new Date() }).where(eq(user.id, targetUserId));
    await logAudit(db, { actorUserId, action: 'user.unsuspend', entityType: 'user', entityId: targetUserId, afterJson: { status: 'active' } });
    return { ok: true, action: 'cleared' as const, member: null };
  }

  // Duration-based input: convert to ISO timestamp.
  let suspendedUntil: string | null = input.suspendedUntil ?? null;
  let indefinite = input.suspendedUntil === 'indefinite';
  let suspensionReason = input.suspensionReason ?? input.reason ?? null;

  if (input.duration && !input.suspendedUntil) {
    const converted = durationToUntil(input.duration);
    suspendedUntil = converted.suspendedUntil;
    indefinite = converted.indefinite;
    suspensionReason = input.reason ?? null;
  }

  const blocked = suspendBlock(target);
  if (blocked === 'expired') {
    await db.update(user).set({ status: 'active', suspendedUntil: null, suspensionReason: null, updatedAt: new Date() }).where(eq(user.id, targetUserId));
    return { ok: true, action: 'cleared' as const, member: null };
  }
  if (blocked !== null) {
    return { ok: true, action: 'already_suspended' as const, member: target };
  }

  const [updated] = await db.update(user)
    .set({
      status: 'suspended',
      suspendedUntil: indefinite ? null : suspendedUntil ? new Date(suspendedUntil) : null,
      suspensionReason: suspensionReason ?? null,
      updatedAt: new Date(),
    })
    .where(eq(user.id, targetUserId))
    .returning();
  await logAudit(db, { actorUserId, action: 'user.suspend', entityType: 'user', entityId: targetUserId, afterJson: { status: updated.status, suspendedUntil: updated.suspendedUntil, suspensionReason: updated.suspensionReason } });
  return { ok: true, action: 'suspended' as const, member: updated };
};

export const deleteMember = async (actorUserId: string, targetUserId: string) => {
  if (targetUserId === actorUserId) throw new AppError('You cannot delete your own account', 400);
  const [existing] = await db.select().from(user).where(eq(user.id, targetUserId));
  if (!existing) throw new AppError('Member not found', 404);
  // Clean up dependent records that lack cascade delete.
  const userOrders = await db.select({ id: orders.id }).from(orders).where(eq(orders.userId, targetUserId));
  for (const o of userOrders) {
    await db.delete(orderItems).where(eq(orderItems.orderId, o.id));
  }
  await db.delete(orders).where(eq(orders.userId, targetUserId));
  await db.delete(session).where(eq(session.userId, targetUserId));
  await db.delete(account).where(eq(account.userId, targetUserId));
  await db.delete(user).where(eq(user.id, targetUserId));
  await logAudit(db, { actorUserId, action: 'user.delete', entityType: 'user', entityId: targetUserId, afterJson: { email: existing.email, name: existing.name } });
  return { ok: true };
};
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/client';
import { auditLogs, collections, contactMessages, orderItems, orders, products, user } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { logAudit, type Tx } from '../../lib/audit';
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

export const listAdminProducts = () => db.select().from(products).orderBy(desc(products.createdAt));

export const getOverview = async () => {
  const [sales] = await db
    .select({ total: sql<number>`coalesce(sum(${orders.totalKobo}), 0)` })
    .from(orders)
    .where(eq(orders.status, 'paid'));
  const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(orders);
  const [lowStock] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(sql`${products.stockCount} <= 5 and ${products.deletedAt} is null`);
  return {
    totalSalesKobo: Number(sales?.total ?? 0),
    orderCount: Number(orderCount?.count ?? 0),
    lowStockCount: Number(lowStock?.count ?? 0),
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

export const listAdminCollections = () =>
  db.select().from(collections).orderBy(desc(collections.sortOrder));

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

export const softDeleteCollection = (actorUserId: string, id: string) =>
  db.transaction(async (tx) => {
    const [before] = await tx.select().from(collections).where(eq(collections.id, id));
    if (!before) throw new AppError('Collection not found', 404);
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
      afterJson: updated,
    });
    return updated;
  });

export const listAuditLogs = (limit = 100) =>
  db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);

export const listAllOrders = () =>
  db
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

export const updateOrderStatus = (actorUserId: string, id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'refunded' | 'cancelled') =>
  setOrderStatus(id, status, actorUserId);

export const listMessages = () => db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));

export const updateMessageStatus = async (id: string, status: 'new' | 'read') => {
  const [message] = await db
    .update(contactMessages)
    .set({ status })
    .where(eq(contactMessages.id, id))
    .returning();
  return message;
};

export const updateMessageReply = async (messageId: string, actorUserId: string, adminReply: string) => {
  const [message] = await db
    .update(contactMessages)
    .set({ adminReply, repliedAt: new Date(), status: 'read' })
    .where(eq(contactMessages.id, messageId))
    .returning();
  await logAudit(db as Tx, {
    actorUserId,
    action: 'message.reply',
    entityType: 'message',
    entityId: messageId,
    afterJson: { adminReply },
  });
  return message;
};

export const listUsers = () =>
  db.select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt));

export const updateUserRole = (actorUserId: string, targetUserId: string, role: 'customer' | 'admin') =>
  db.transaction(async (tx) => {
    if (targetUserId === actorUserId && role !== 'admin') throw new AppError('You cannot revoke your own admin role', 400);
    const [updated] = await tx.update(user).set({ role }).where(eq(user.id, targetUserId)).returning();
    await logAudit(tx, { actorUserId, action: 'user.role_change', entityType: 'user', entityId: targetUserId, afterJson: { role } });
    return updated;
  });
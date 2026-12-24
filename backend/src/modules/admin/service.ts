import { desc, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { contactMessages, orders } from '../../db/schema';
import { AppError } from '../../lib/errors';

export const listAllOrders = () => db.select().from(orders).orderBy(desc(orders.createdAt));

export const updateOrderStatus = async (id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'canceled') => {
  const [order] = await db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
  if (!order) throw new AppError('Order not found', 404);
  return order;
};

export const listMessages = () => db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));

export const updateMessageStatus = async (id: string, status: 'new' | 'read') => {
  const [message] = await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, id)).returning();
  if (!message) throw new AppError('Message not found', 404);
  return message;
};
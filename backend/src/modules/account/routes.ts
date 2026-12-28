import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { desc, eq, and, inArray, sql } from 'drizzle-orm';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { db } from '../../db/client';
import { contactMessages, messageReplies } from '../../db/schema';
import { AppError } from '../../lib/errors';

type MessageReply = {
  id: string;
  messageId: string;
  senderRole: string;
  body: string;
  isRead: boolean;
  createdAt: string | Date;
};

const messageInput = z.object({
  message: z.string().min(1).max(5000),
  threadId: z.string().uuid().optional(),
  productId: z.string().optional(),
  productTitle: z.string().optional(),
  productSlug: z.string().optional(),
  productImage: z.string().optional(),
  productPrice: z.string().optional(),
});

type ThreadWithReplies = {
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
  replies: {
    id: string;
    senderRole: 'user' | 'admin';
    body: string;
    isRead: boolean;
    createdAt: string;
  }[];
  lastActivity: string;
};

export const accountRoutes = new Hono<AuthEnv>()
  .get('/messages', requireAuth, async (c) => {
    const userId = c.get('user').id;

      const threads = await db
        .select()
        .from(contactMessages)
        .where(and(eq(contactMessages.userId, userId), eq(contactMessages.deletedByUser, false)))
        .orderBy(desc(contactMessages.createdAt));

    const threadIds = threads.map((t) => t.id);
    let allReplies: MessageReply[] = [];
    if (threadIds.length > 0) {
      allReplies = await db
        .select()
        .from(messageReplies)
        .where(inArray(messageReplies.messageId, threadIds))
        .orderBy(desc(messageReplies.createdAt));
    }

    const repliesByThread = new Map<string, MessageReply[]>();
    for (const r of allReplies) {
      const arr = repliesByThread.get(r.messageId) ?? [];
      arr.push(r);
      repliesByThread.set(r.messageId, arr);
    }

    const result: ThreadWithReplies[] = threads.map((t) => {
      const threadReplies = (repliesByThread.get(t.id) ?? []).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      const unreadCount = threadReplies.filter((r) => r.senderRole === 'admin' && !r.isRead).length;
      const lastActivity = (() => {
        const candidates = [t.createdAt, ...threadReplies.map((r) => r.createdAt)];
        return candidates.reduce((a, b) => (new Date(a) > new Date(b) ? a : b));
      })();
      return {
        id: t.id,
        name: t.name,
        email: t.email,
        message: t.message,
        userId: t.userId,
        productId: t.productId,
        productTitle: t.productTitle,
        productSlug: t.productSlug,
        productImage: t.productImage,
        productPrice: t.productPrice,
        status: t.status,
        createdAt: new Date(t.createdAt).toISOString(),
        unreadCount,
        replies: threadReplies.map((r) => ({
          id: r.id,
          senderRole: r.senderRole as 'user' | 'admin',
          body: r.body,
          isRead: r.isRead,
          createdAt: new Date(r.createdAt).toISOString(),
        })),
        lastActivity: new Date(lastActivity).toISOString(),
      };
    });

    result.sort(
      (a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime(),
    );

    return c.json(result);
  })
  .post(
    '/messages',
    requireAuth,
    zValidator('json', messageInput),
    async (c) => {
      const input = c.req.valid('json');
      const userId = c.get('user').id;
      const userEmail = c.get('user').email;
      const userName = c.get('user').name ?? userEmail ?? 'Customer';

      if (input.threadId) {
        const [thread] = await db
          .select()
          .from(contactMessages)
          .where(
            and(eq(contactMessages.id, input.threadId), eq(contactMessages.userId, userId)),
          );
        if (!thread) throw new AppError('Thread not found', 404);
        if (thread.status === 'closed') throw new AppError('This conversation has been closed', 400);

        const [reply] = await db
          .insert(messageReplies)
          .values({ messageId: input.threadId, senderRole: 'user', body: input.message })
          .returning();

        await db
          .update(contactMessages)
          .set({ status: 'open', userHasRead: true })
          .where(eq(contactMessages.id, input.threadId));

        return c.json({ threadId: input.threadId, reply }, 201);
      }

        const [thread] = await db
          .insert(contactMessages)
          .values({
            name: userName,
            email: userEmail,
            message: input.message,
            userId,
            productId: input.productId ?? null,
            productTitle: input.productTitle ?? null,
            productSlug: input.productSlug ?? null,
            productPrice: input.productPrice ?? null,
            status: 'open',
            userHasRead: true,
          })
        .returning();

      return c.json({ threadId: thread.id, thread }, 201);
    },
  )
  .delete(
    '/messages/:id',
    requireAuth,
    zValidator('param', z.object({ id: z.string().uuid() })),
    async (c) => {
      const userId = c.get('user').id;
      const { id } = c.req.valid('param');

      const [existing] = await db
        .select()
        .from(contactMessages)
        .where(and(eq(contactMessages.id, id), eq(contactMessages.userId, userId)));
      if (!existing) throw new AppError('Thread not found', 404);

      // Soft-delete: mark as deleted by user
      await db
        .update(contactMessages)
        .set({ deletedByUser: true })
        .where(eq(contactMessages.id, id));

      // Only hard-delete if both user and admin have deleted
      if (existing.deletedByAdmin) {
        await db.delete(contactMessages).where(eq(contactMessages.id, id));
      }

      return c.json({ ok: true });
    },
  )
  .patch(
    '/messages/:id/read',
    requireAuth,
    zValidator('param', z.object({ id: z.string().uuid() })),
    async (c) => {
      const userId = c.get('user').id;
      const { id } = c.req.valid('param');

      // Safely ensure is_read column exists
      try {
        await db.execute(sql`ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false`);
      } catch {
        // column likely already exists
      }

      const [existing] = await db
        .select()
        .from(contactMessages)
        .where(and(eq(contactMessages.id, id), eq(contactMessages.userId, userId)));
      if (!existing) throw new AppError('Thread not found', 404);

      await db
        .update(contactMessages)
        .set({ status: 'read', userHasRead: true })
        .where(eq(contactMessages.id, id));

      await db
        .execute(sql`UPDATE message_replies SET is_read = true WHERE message_id = ${id} AND sender_role = 'admin'`);

      return c.json({ ok: true });
    },
  )
  .patch(
    '/messages/:id/close',
    requireAuth,
    zValidator('param', z.object({ id: z.string().uuid() })),
    async (c) => {
      const userId = c.get('user').id;
      const { id } = c.req.valid('param');

      const [existing] = await db
        .select()
        .from(contactMessages)
        .where(and(eq(contactMessages.id, id), eq(contactMessages.userId, userId)));
      if (!existing) throw new AppError('Thread not found', 404);

      await db
        .update(contactMessages)
        .set({ status: 'closed' })
        .where(eq(contactMessages.id, id));

      return c.json({ ok: true });
    },
  );

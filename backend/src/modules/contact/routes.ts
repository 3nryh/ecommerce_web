import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { desc, eq } from 'drizzle-orm';
import { requireAuth, type AuthEnv } from '../../middleware/auth';
import { db } from '../../db/client';
import { contactMessages } from '../../db/schema';
import { loadSecrets } from '../../lib/secrets';

const contactTarget = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine(
    (value) =>
      z.string().email().safeParse(value).success || /^[\d\s+()-]{7,}$/.test(value),
    'Enter a valid email or phone number',
  );

export const contactRoutes = new Hono<AuthEnv>()
  .get('/', async (c) => {
    const { phone } = await loadSecrets();
    return c.json({
      phone,
      whatsappUrl: `https://wa.me/${phone.replace(/^0/, '234')}`,
    });
  })
  .get('/messages', requireAuth, async (c) => {
    const userId = c.get('user').id;
    const messages = await db
      .select()
      .from(contactMessages)
      .where(eq(contactMessages.userId, userId))
      .orderBy(desc(contactMessages.createdAt));
    return c.json(messages);
  })
  .post(
    '/',
    requireAuth,
    zValidator(
      'json',
      z.object({
        name: z.string().min(1),
        email: contactTarget,
        message: z.string().min(1),
        productId: z.string().optional(),
        productTitle: z.string().optional(),
        productSlug: z.string().optional(),
        productImage: z.string().optional(),
        productPrice: z.string().optional(),
      }),
    ),
    async (c) => {
      const input = c.req.valid('json');
      const sessionUser = c.get('user');
      const userId = sessionUser.id;
      const userEmail = sessionUser.email;
      const userName = sessionUser.name ?? userEmail ?? 'Customer';
      const [message] = await db
        .insert(contactMessages)
        .values({
          name: userName,
          email: userEmail,
          message: input.message,
          userId,
          productId: input.productId ?? null,
          productTitle: input.productTitle ?? null,
          productSlug: input.productSlug ?? null,
          productImage: input.productImage ?? null,
          productPrice: input.productPrice ?? null,
        })
        .returning();
      return c.json(message, 201);
    },
  );

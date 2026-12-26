import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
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

export const contactRoutes = new Hono()
  .get('/', async (c) => {
    const { phone } = await loadSecrets();
    return c.json({
      phone,
      whatsappUrl: `https://wa.me/${phone.replace(/^0/, '234')}`,
    });
  })
  .post(
    '/',
    zValidator(
      'json',
      z.object({
        name: z.string().min(1),
        email: contactTarget,
        message: z.string().min(1),
      }),
    ),
    async (c) => {
      const input = c.req.valid('json');
      const [message] = await db.insert(contactMessages).values(input).returning();
      return c.json(message, 201);
    },
  );
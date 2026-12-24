import { z } from 'zod';

const text = z.string().trim().min(2).max(200);

export const createOrder = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(10) }))
    .min(1)
    .max(20),
  shipping: z.object({ fullName: text, phone: text, line: text, city: text, state: text }),
  note: z.string().max(500).optional(),
});

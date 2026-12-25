import { z } from 'zod';

const item = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

export const cartQuery = z.object({
  items: z.array(item).min(1).max(50),
});

export const addItem = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99).default(1),
});

export const updateQuantity = z.object({
  quantity: z.number().int().min(0).max(99),
});
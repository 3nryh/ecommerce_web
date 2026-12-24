import { z } from 'zod';

const text = z.string().trim().min(2).max(200);
const picks = z.array(z.string().max(60)).max(20);

export const updateProfile = z.object({
  phone: z.string().trim().max(20),
  favoriteBrands: picks,
  favoriteTags: picks,
});
export const newAddress = z.object({
  fullName: text,
  phone: text,
  line: text,
  city: text,
  state: text,
  isDefault: z.boolean(),
});
export const idParam = z.object({ id: z.string().uuid() });
export const productParam = z.object({ productId: z.string().uuid() });

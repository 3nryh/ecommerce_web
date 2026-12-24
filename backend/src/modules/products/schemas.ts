import { z } from 'zod';
import { pageQuery } from '../../lib/pagination';

export const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  brand: z.string().optional(),
  tag: z.string().optional(),
  minKobo: z.coerce.number().int().min(0).optional(),
  maxKobo: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'popular']).default('newest'),
  ...pageQuery,
});

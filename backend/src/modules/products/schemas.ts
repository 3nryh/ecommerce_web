import { z } from 'zod';
import { pageQuery } from '../../lib/pagination';

export const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(80).optional(),
  collection: z.string().trim().max(80).optional(),
  minKobo: z.coerce.number().int().min(0).optional(),
  maxKobo: z.coerce.number().int().min(0).optional(),
  sort: z
    .enum(['newest', 'price-asc', 'price-desc', 'top-rated', 'top-sold'])
    .default('newest'),
  ...pageQuery,
});
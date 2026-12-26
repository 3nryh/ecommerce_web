import { z } from 'zod';

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(20),
};

export const offset = (page: number, limit: number) => (page - 1) * limit;

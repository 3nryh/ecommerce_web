import { z } from 'zod';

const media = z.object({
  images: z.array(z.string().url()).default([]),
  videos: z.array(z.string().url()).default([]),
});

export const productInput = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().toLowerCase().max(200).optional(),
  brand: z.string().trim().max(80).default(''),
  subtitle: z.string().trim().max(200).optional(),
  description: z.string().max(5000).default(''),
  tags: z.array(z.string().trim().max(80)).default([]),
  media: media.default({ images: [], videos: [] }),
  priceKobo: z.number().int().min(0),
  compareAtKobo: z.number().int().min(0).nullable().optional(),
  stockCount: z.number().int().min(0),
  ratingAvg: z.number().min(0).max(5).default(0),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  collectionId: z.string().uuid().nullable().optional(),
});

export const updateProductInput = productInput.partial();

export const collectionInput = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().toLowerCase().max(200).optional(),
  description: z.string().max(2000).default(''),
  imageUrl: z.string().url().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const updateCollectionInput = collectionInput.partial();

export const stockInput = z.object({
  stockCount: z.number().int().min(0),
});
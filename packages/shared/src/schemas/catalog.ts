import { z } from 'zod';
import { FOOD_TYPES } from '../constants';

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  emoji: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});
export type Category = z.infer<typeof categorySchema>;

export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  ingredients: z.array(z.string()).default([]),
  imageUrl: z.string().nullable().optional(),
  /** price in paise (integer) to avoid float drift */
  price: z.number().int().nonnegative(),
  foodType: z.enum(FOOD_TYPES),
  prepTimeMins: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5),
  ratingCount: z.number().int().nonnegative(),
  isAvailable: z.boolean(),
  isPopular: z.boolean(),
  isTrending: z.boolean(),
  isSpecialToday: z.boolean(),
  categoryId: z.string(),
  category: categorySchema.optional(),
});
export type Product = z.infer<typeof productSchema>;

/** List query: pagination + filtering + sorting + search. */
export const productQuerySchema = z.object({
  q: z.string().trim().optional(),
  categorySlug: z.string().optional(),
  foodType: z.enum(FOOD_TYPES).optional(),
  isPopular: z.coerce.boolean().optional(),
  isTrending: z.coerce.boolean().optional(),
  isSpecialToday: z.coerce.boolean().optional(),
  available: z.coerce.boolean().optional(),
  sort: z.enum(['popular', 'rating', 'price_asc', 'price_desc', 'newest']).default('popular'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

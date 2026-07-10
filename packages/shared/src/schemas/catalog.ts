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

// ──────────── admin CRUD inputs ────────────

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(80),
  categoryId: z.string().min(1, 'Pick a category'),
  price: z.number().int().nonnegative(), // paise
  description: z.string().max(500).nullish(),
  ingredients: z.array(z.string().trim().min(1)).max(30).optional(),
  imageUrl: z.string().url().nullish(),
  foodType: z.enum(FOOD_TYPES).default('VEG'),
  prepTimeMins: z.number().int().min(1).max(180).default(10),
  isAvailable: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isSpecialToday: z.boolean().default(false),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(40),
  emoji: z.string().trim().max(8).nullish(),
  imageUrl: z.string().url().nullish(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema.partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

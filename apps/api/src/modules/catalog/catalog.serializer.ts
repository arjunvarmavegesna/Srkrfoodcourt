import type { Category, Product } from '@prisma/client';
import type { Category as ApiCategory, Product as ApiProduct } from '@srkr/shared';

export function serializeCategory(c: Category): ApiCategory {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    emoji: c.emoji,
    imageUrl: c.imageUrl,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
  };
}

export function serializeProduct(p: Product & { category?: Category | null }): ApiProduct {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    ingredients: p.ingredients,
    imageUrl: p.imageUrl,
    price: p.price,
    foodType: p.foodType,
    prepTimeMins: p.prepTimeMins,
    rating: p.rating,
    ratingCount: p.ratingCount,
    isAvailable: p.isAvailable,
    isPopular: p.isPopular,
    isTrending: p.isTrending,
    isSpecialToday: p.isSpecialToday,
    categoryId: p.categoryId,
    category: p.category ? serializeCategory(p.category) : undefined,
  };
}

import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { ProductQuery } from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { paginate, type Paginated } from '../../common/dto/paginated';
import { serializeCategory, serializeProduct } from './catalog.serializer';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async categories() {
    const rows = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map(serializeCategory);
  }

  async products(query: ProductQuery): Promise<Paginated<ReturnType<typeof serializeProduct>>> {
    const where: Prisma.ProductWhereInput = {};

    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.categorySlug) where.category = { slug: query.categorySlug };
    if (query.foodType) where.foodType = query.foodType;
    if (query.isPopular !== undefined) where.isPopular = query.isPopular;
    if (query.isTrending !== undefined) where.isTrending = query.isTrending;
    if (query.isSpecialToday !== undefined) where.isSpecialToday = query.isSpecialToday;
    if (query.available !== undefined) where.isAvailable = query.available;

    const orderBy = this.orderBy(query.sort);
    const skip = (query.page - 1) * query.limit;

    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
        include: { category: true },
      }),
      this.prisma.product.count({ where }),
    ]);

    return paginate(rows.map(serializeProduct), total, query.page, query.limit);
  }

  async productBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return serializeProduct(product);
  }

  private orderBy(sort: ProductQuery['sort']): Prisma.ProductOrderByWithRelationInput[] {
    switch (sort) {
      case 'rating':
        return [{ rating: 'desc' }, { ratingCount: 'desc' }];
      case 'price_asc':
        return [{ price: 'asc' }];
      case 'price_desc':
        return [{ price: 'desc' }];
      case 'newest':
        return [{ createdAt: 'desc' }];
      case 'popular':
      default:
        return [{ isPopular: 'desc' }, { rating: 'desc' }];
    }
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  CreateCategoryInput,
  CreateProductInput,
  ProductQuery,
  UpdateCategoryInput,
  UpdateProductInput,
} from '@srkr/shared';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { paginate, type Paginated } from '../../common/dto/paginated';
import { serializeCategory, serializeProduct } from './catalog.serializer';

export interface UploadedImage {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

const UPLOAD_DIR = process.env.UPLOADS_DIR ?? '/var/www/srkr-uploads';
const UPLOAD_BASE = process.env.UPLOADS_BASE_URL ?? 'https://api.srkrfoodcourt.com/uploads';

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

  // ──────────── admin: categories ────────────

  async adminCategories() {
    const rows = await this.prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    return rows.map((c) => ({ ...serializeCategory(c), productCount: c._count.products }));
  }

  async createCategory(input: CreateCategoryInput) {
    const slug = await this.uniqueSlug(input.name, 'category');
    const c = await this.prisma.category.create({ data: { ...input, slug } });
    return serializeCategory(c);
  }

  async updateCategory(id: string, input: UpdateCategoryInput) {
    await this.mustFindCategory(id);
    const c = await this.prisma.category.update({ where: { id }, data: input });
    return serializeCategory(c);
  }

  async deleteCategory(id: string) {
    await this.mustFindCategory(id);
    const count = await this.prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      throw new BadRequestException(`Move or delete its ${count} product(s) first.`);
    }
    await this.prisma.category.delete({ where: { id } });
    return { ok: true };
  }

  // ──────────── admin: products ────────────

  async adminProducts(query: ProductQuery): Promise<Paginated<ReturnType<typeof serializeProduct>>> {
    const where: Prisma.ProductWhereInput = {};
    if (query.q) where.name = { contains: query.q, mode: 'insensitive' };
    if (query.categorySlug) where.category = { slug: query.categorySlug };
    if (query.available !== undefined) where.isAvailable = query.available;

    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: query.limit,
        include: { category: true },
      }),
      this.prisma.product.count({ where }),
    ]);
    return paginate(rows.map(serializeProduct), total, query.page, query.limit);
  }

  async createProduct(input: CreateProductInput) {
    await this.mustFindCategory(input.categoryId);
    const slug = await this.uniqueSlug(input.name, 'product');
    const p = await this.prisma.product.create({
      data: { ...input, ingredients: input.ingredients ?? [], slug },
      include: { category: true },
    });
    return serializeProduct(p);
  }

  async updateProduct(id: string, input: UpdateProductInput) {
    await this.mustFindProduct(id);
    if (input.categoryId) await this.mustFindCategory(input.categoryId);
    const p = await this.prisma.product.update({
      where: { id },
      data: input,
      include: { category: true },
    });
    return serializeProduct(p);
  }

  async deleteProduct(id: string) {
    await this.mustFindProduct(id);
    const count = await this.prisma.orderItem.count({ where: { productId: id } });
    if (count > 0) {
      throw new BadRequestException('This item has past orders — mark it Out of Stock instead.');
    }
    await this.prisma.product.delete({ where: { id } });
    return { ok: true };
  }

  // ──────────── image upload (local disk; R2-ready) ────────────

  async saveUpload(file?: UploadedImage): Promise<{ url: string }> {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!file.mimetype?.startsWith('image/')) throw new BadRequestException('Only image files are allowed');
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const ext = (file.originalname.match(/\.[a-z0-9]+$/i)?.[0] ?? '.jpg').toLowerCase();
    const name = `${randomUUID()}${ext}`;
    await fs.writeFile(join(UPLOAD_DIR, name), file.buffer);
    return { url: `${UPLOAD_BASE}/${name}` };
  }

  // ──────────── helpers ────────────

  private async mustFindProduct(id: string) {
    const p = await this.prisma.product.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  private async mustFindCategory(id: string) {
    const c = await this.prisma.category.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Category not found');
    return c;
  }

  private slugify(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private async uniqueSlug(name: string, model: 'product' | 'category'): Promise<string> {
    const base = this.slugify(name) || model;
    let slug = base;
    let n = 1;
    for (;;) {
      const exists =
        model === 'product'
          ? await this.prisma.product.findUnique({ where: { slug } })
          : await this.prisma.category.findUnique({ where: { slug } });
      if (!exists) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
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

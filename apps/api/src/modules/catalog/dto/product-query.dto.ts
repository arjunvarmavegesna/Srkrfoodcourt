import { createZodDto } from 'nestjs-zod';
import { productQuerySchema } from '@srkr/shared';

export class ProductQueryDto extends createZodDto(productQuerySchema) {}

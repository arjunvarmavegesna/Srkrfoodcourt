import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { createOrderSchema, ORDER_STATUSES } from '@srkr/shared';

export class CreateOrderDto extends createZodDto(createOrderSchema) {}

export const updateStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});
export class UpdateOrderStatusDto extends createZodDto(updateStatusSchema) {}

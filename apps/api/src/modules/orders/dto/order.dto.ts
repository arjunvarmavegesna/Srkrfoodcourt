import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import {
  createOrderSchema,
  manageOrdersQuerySchema,
  ORDER_STATUSES,
  verifyPickupSchema,
} from '@srkr/shared';

export class CreateOrderDto extends createZodDto(createOrderSchema) {}

export class VerifyPickupDto extends createZodDto(verifyPickupSchema) {}

export class ManageOrdersQueryDto extends createZodDto(manageOrdersQuerySchema) {}

export const updateStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});
export class UpdateOrderStatusDto extends createZodDto(updateStatusSchema) {}

import { createZodDto } from 'nestjs-zod';
import { createPaymentSchema, verifyPaymentSchema } from '@srkr/shared';

export class CreatePaymentDto extends createZodDto(createPaymentSchema) {}
export class VerifyPaymentDto extends createZodDto(verifyPaymentSchema) {}

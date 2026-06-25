import { createZodDto } from 'nestjs-zod';
import { refreshSchema, requestOtpSchema, verifyOtpSchema } from '@srkr/shared';

export class RequestOtpDto extends createZodDto(requestOtpSchema) {}
export class VerifyOtpDto extends createZodDto(verifyOtpSchema) {}
export class RefreshDto extends createZodDto(refreshSchema) {}

import { z } from 'zod';
import { ROLES } from '../constants';

export const userSchema = z.object({
  id: z.string(),
  phone: z.string(),
  name: z.string().nullable().optional(),
  role: z.enum(ROLES),
  loyaltyPoints: z.number().int().default(0),
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const authResultSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: userSchema,
});
export type AuthResult = z.infer<typeof authResultSchema>;

import type { User } from '@prisma/client';
import type { User as ApiUser } from '@srkr/shared';

/** Map a Prisma User to the public API shape (no internal flags). */
export function serializeUser(user: User): ApiUser {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
    loyaltyPoints: user.loyaltyPoints,
    createdAt: user.createdAt.toISOString(),
  };
}

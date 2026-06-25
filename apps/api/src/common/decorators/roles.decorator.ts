import { SetMetadata } from '@nestjs/common';
import type { Role } from '@srkr/shared';

export const ROLES_KEY = 'roles';
/** Restrict a route to one or more roles (used with RolesGuard). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

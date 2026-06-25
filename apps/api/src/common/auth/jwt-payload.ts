import type { Role } from '@srkr/shared';

export interface JwtPayload {
  sub: string; // user id
  phone: string;
  role: Role;
}

export interface AuthUser extends JwtPayload {}

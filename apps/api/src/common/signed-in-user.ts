import type { Role } from '@kelolakios/shared';

/** The user that the sign-in guard puts on every signed-in request. */
export interface SignedInUser {
  id: string;
  tenantId: string;
  username: string;
  role: Role;
  mustChangePassword: boolean;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: SignedInUser;
  }
}

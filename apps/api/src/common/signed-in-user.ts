/** The user that the sign-in guard puts on every signed-in request. */
export interface SignedInUser {
  id: string;
  tenantId: string;
  email: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: SignedInUser;
  }
}

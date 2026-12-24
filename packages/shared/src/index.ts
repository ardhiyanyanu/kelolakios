export const APP_NAME = 'KelolaKios';

/** Response of GET /me. */
export interface Me {
  email: string;
  tenantName: string;
}

/** One item of the response of GET /users. */
export interface TenantUser {
  id: string;
  email: string;
}

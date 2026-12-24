import { z } from 'zod';
import { nameSchema } from './common.js';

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

/** What a receipt shows about the shop. */
export const shopDetailsSchema = z.object({
  name: nameSchema,
  address: z.string().trim().max(200, 'Alamat terlalu panjang.'),
  phone: z.string().trim().max(30, 'Nomor telepon terlalu panjang.'),
});
export type ShopDetails = z.infer<typeof shopDetailsSchema>;

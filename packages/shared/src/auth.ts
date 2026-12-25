import { z } from 'zod';
import { type Role, roleSchema } from './access.js';
import { idSchema, nameSchema } from './common.js';

/** Response of GET /me and POST /sign-in. */
export interface Me {
  id: string;
  username: string;
  role: Role;
  tenantName: string;
  /** Signed in with a temporary password. Nothing else works until it changes. */
  mustChangePassword: boolean;
}

/** Response of GET /sign-in: whose address this is. */
export interface SignInInfo {
  tenantName: string;
}

/** Typed capitals are accepted: a username is always lower case. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9._-]{3,30}$/,
    'Nama pengguna harus 3 sampai 30 karakter: huruf, angka, titik, tanda hubung, atau garis bawah.',
  );

export const passwordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .max(200, 'Kata sandi terlalu panjang.');

/** Says nothing about the rules: a wrong username is simply not found. */
export const signInSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Nama pengguna harus diisi.')
    .max(100, 'Nama pengguna terlalu panjang.'),
  password: z
    .string()
    .min(1, 'Kata sandi harus diisi.')
    .max(200, 'Kata sandi terlalu panjang.'),
});
export type SignIn = z.infer<typeof signInSchema>;

/** A new password of one's own, or a temporary one for another user. */
export const setPasswordSchema = z.object({ password: passwordSchema });
export type SetPassword = z.infer<typeof setPasswordSchema>;

export const createUserSchema = z.object({
  id: idSchema,
  username: usernameSchema,
  role: roleSchema,
  /** Temporary: the user must change it at the first sign-in. */
  password: passwordSchema,
});
export type CreateUser = z.infer<typeof createUserSchema>;

export const setRoleSchema = z.object({ role: roleSchema });
export type SetRole = z.infer<typeof setRoleSchema>;

export const setActiveSchema = z.object({ active: z.boolean() });
export type SetActive = z.infer<typeof setActiveSchema>;

/** One item of the response of GET /users. */
export interface TenantUser {
  id: string;
  username: string;
  role: Role;
  active: boolean;
}

/** What a receipt shows about the shop. */
export const shopDetailsSchema = z.object({
  name: nameSchema,
  address: z.string().trim().max(200, 'Alamat terlalu panjang.'),
  phone: z.string().trim().max(30, 'Nomor telepon terlalu panjang.'),
});
export type ShopDetails = z.infer<typeof shopDetailsSchema>;

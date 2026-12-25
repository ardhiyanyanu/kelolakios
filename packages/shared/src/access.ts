import { z } from 'zod';

/** The parts of the app that a role can or cannot use. */
export const ACCESS_MODULES = [
  'sales',
  'cash-session',
  'design-jobs',
  'print-orders',
  'price-list',
  'stock',
  'machines',
  'meter-readings',
  'expenses',
  'reports',
  'shop',
  'users',
] as const;
export type AccessModule = (typeof ACCESS_MODULES)[number];

/** `write` includes `read`. */
export type AccessLevel = 'none' | 'read' | 'write';

export const roleSchema = z.enum(['owner', 'kasir'], {
  error: 'Peran harus dipilih.',
});
export type Role = z.infer<typeof roleSchema>;

/**
 * What each role may do. The only place that says so: the API and the web app
 * both ask `canAccess`, and never look at the name of a role.
 */
export const ROLE_ACCESS: Record<Role, Record<AccessModule, AccessLevel>> = {
  owner: {
    sales: 'write',
    'cash-session': 'write',
    'design-jobs': 'write',
    'print-orders': 'write',
    'price-list': 'write',
    stock: 'write',
    machines: 'write',
    'meter-readings': 'write',
    expenses: 'write',
    reports: 'write',
    shop: 'write',
    users: 'write',
  },
  kasir: {
    sales: 'write',
    'cash-session': 'write',
    'design-jobs': 'write',
    'print-orders': 'write',
    'price-list': 'read',
    stock: 'read',
    machines: 'read',
    'meter-readings': 'write',
    expenses: 'none',
    reports: 'none',
    shop: 'read',
    users: 'none',
  },
};

export function canAccess(
  role: Role,
  module: AccessModule,
  level: Exclude<AccessLevel, 'none'>,
): boolean {
  const given = ROLE_ACCESS[role][module];
  return given === 'write' || given === level;
}

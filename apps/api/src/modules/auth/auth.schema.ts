import type { Role } from '@kelolakios/shared';
import {
  type AnyPgColumn,
  boolean,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const tenants = pgTable('tenants', {
  id: uuid().primaryKey(),
  /** For scripts, and the first part of the address. Not shown in the app. */
  shortName: text('short_name').notNull().unique(),
  /** The shop name, printed on receipts. */
  name: text().notNull(),
  address: text().notNull().default(''),
  phone: text().notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** The web addresses of each Tenant. The address decides the Tenant. */
export const tenantHosts = pgTable(
  'tenant_hosts',
  {
    /** In lower case and without a port, such as kelolakios.ardhiyan.dev. */
    host: text().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
  },
  (table) => [index('tenant_hosts_tenant_id_idx').on(table.tenantId)],
);

/** Never deleted, so that a username is never used again. */
export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
    /** Always lower case. */
    username: text().notNull(),
    /** `null`: cannot sign in until a password is set. */
    passwordHash: text('password_hash'),
    mustChangePassword: boolean('must_change_password').notNull(),
    role: text().$type<Role>().notNull(),
    active: boolean().notNull().default(true),
    /** Wrong passwords in a row. */
    failedSignIns: integer('failed_sign_ins').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique('users_tenant_username_key').on(table.tenantId, table.username),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    /** The hash of the cookie. The cookie itself is never stored. */
    id: text().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);

/**
 * The username of who made a record. `null`: made before the app recorded it.
 * A username never changes and is never used again, so it names one user.
 */
export const enteredBy = (name = 'entered_by') => text(name);

/** Goes with `enteredBy`: it must be a user of the same Tenant. */
export const enteredByUser = (tenantId: AnyPgColumn, username: AnyPgColumn) =>
  foreignKey({
    columns: [tenantId, username],
    foreignColumns: [users.tenantId, users.username],
  });

export type ShopDetails = Pick<
  typeof tenants.$inferSelect,
  'name' | 'address' | 'phone'
>;

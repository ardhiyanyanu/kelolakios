import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const tenants = pgTable('tenants', {
  id: uuid().primaryKey(),
  /** The shop name, printed on receipts. */
  name: text().notNull(),
  address: text().notNull().default(''),
  phone: text().notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
    /** Always lower case. */
    email: text().notNull().unique(),
    /** Set at the first sign-in. */
    clerkUserId: text('clerk_user_id').unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('users_tenant_id_idx').on(table.tenantId)],
);

export type ShopDetails = Pick<
  typeof tenants.$inferSelect,
  'name' | 'address' | 'phone'
>;

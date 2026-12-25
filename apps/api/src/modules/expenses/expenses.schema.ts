import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';
import { cashSessions } from '../cash-session/cash-session.schema.js';
import { ofMachine } from '../machines/machines.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

/** `null`: the money did not touch the drawer. */
const cashSessionId = () =>
  uuid('cash_session_id').references(() => cashSessions.id);

export const expenseCategories = pgTable(
  'expense_categories',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    retired: boolean().notNull(),
    forPurchases: boolean('for_purchases').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique('expense_categories_name_key').on(table.tenantId, table.name),
    uniqueIndex('expense_categories_one_for_purchases_idx')
      .on(table.tenantId)
      .where(sql`${table.forPurchases}`),
  ],
);

export const EXPENSE_MACHINE_KEY = 'expenses_machine_fkey';

/** Append-only. A wrong Expense gets a row in `expense_voids`. */
export const expenses = pgTable(
  'expenses',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => expenseCategories.id),
    cashSessionId: cashSessionId(),
    /** The day at the shop on which it was paid. */
    day: date({ mode: 'string' }).notNull(),
    description: text().notNull(),
    amount: rupiah('amount').notNull(),
    /** The machine it was paid for. */
    machineId: uuid('machine_id'),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    ofMachine(EXPENSE_MACHINE_KEY, table.tenantId, table.machineId),
    index('expenses_tenant_day_idx').on(table.tenantId, table.day),
  ],
);

export const expenseVoids = pgTable(
  'expense_voids',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** Unique: an Expense is voided once. */
    expenseId: uuid('expense_id')
      .notNull()
      .unique()
      .references(() => expenses.id),
    /** The session that got the money back. */
    cashSessionId: cashSessionId(),
    day: date({ mode: 'string' }).notNull(),
    reason: text().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    index('expense_voids_tenant_day_idx').on(table.tenantId, table.day),
  ],
);

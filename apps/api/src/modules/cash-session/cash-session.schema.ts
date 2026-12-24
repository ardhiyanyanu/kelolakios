import type { CashEntryKind } from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { tenants } from '../auth/auth.schema.js';

export const cashSessions = pgTable(
  'cash_sessions',
  {
    id: uuid().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
    openedAt: timestamp('opened_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    openingCash: rupiah('opening_cash').notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    countedCash: rupiah('counted_cash'),
  },
  (table) => [
    index('cash_sessions_tenant_opened_idx').on(table.tenantId, table.openedAt),
    // The database itself refuses a second open session.
    uniqueIndex('cash_sessions_one_open_idx')
      .on(table.tenantId)
      .where(sql`${table.closedAt} is null`),
  ],
);

/** Append-only: each change to the cash in the drawer. */
export const cashEntries = pgTable(
  'cash_entries',
  {
    id: uuid().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
    cashSessionId: uuid('cash_session_id')
      .notNull()
      .references(() => cashSessions.id),
    kind: text().$type<CashEntryKind>().notNull(),
    /** Negative when the cash leaves the drawer. */
    amount: rupiah('amount').notNull(),
    note: text().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('cash_entries_session_id_idx').on(table.cashSessionId)],
);

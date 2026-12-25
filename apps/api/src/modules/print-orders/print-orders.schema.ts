import type { PrintOptions, PrintOrderStatus } from '@kelolakios/shared';
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

/** Deleted at the end of the day, with its files in the bucket. */
export const printOrders = pgTable(
  'print_orders',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    browserId: uuid('browser_id').notNull(),
    customerName: text('customer_name').notNull(),
    phone: text().notNull(),
    note: text().notNull(),
    /** `uploading`: not sent yet, and not shown to the shop. */
    status: text().$type<PrintOrderStatus | 'uploading'>().notNull(),
    /** These three are set when it is sent. */
    dailyNumber: integer('daily_number'),
    day: date({ mode: 'string' }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    takenBy: enteredBy('taken_by'),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.takenBy),
    index('print_orders_tenant_id_idx').on(table.tenantId),
  ],
);

export const printOrderFiles = pgTable(
  'print_order_files',
  {
    /** Unique only within the order: the device makes it. */
    id: uuid().notNull(),
    tenantId: tenantId(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => printOrders.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    name: text().notNull(),
    /** In bytes. */
    size: integer().notNull(),
    colour: text().$type<PrintOptions['colour']>().notNull(),
    paper: text().$type<PrintOptions['paper']>().notNull(),
    paperSize: text('paper_size').$type<PrintOptions['paperSize']>().notNull(),
    sides: integer().$type<PrintOptions['sides']>().notNull(),
    copies: integer().notNull(),
    /** It is in the bucket. */
    uploaded: boolean().notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.id] })],
);

/**
 * The last number given on the last day with an order. Kept apart, because a
 * number is not used again after its order is deleted.
 */
export const printOrderNumbers = pgTable('print_order_numbers', {
  tenantId: tenantId().primaryKey(),
  day: date({ mode: 'string' }).notNull(),
  last: integer().notNull(),
});

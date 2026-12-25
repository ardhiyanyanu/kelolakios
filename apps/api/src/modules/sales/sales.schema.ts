import {
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';
import { cashSessions } from '../cash-session/cash-session.schema.js';
import { services } from '../price-list/price-list.schema.js';
import { goods } from '../stock/stock.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

const cashSessionId = () =>
  uuid('cash_session_id')
    .notNull()
    .references(() => cashSessions.id);

/** Append-only. A wrong Sale gets a row in `sale_voids`. */
export const sales = pgTable(
  'sales',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    cashSessionId: cashSessionId(),
    /** The day at the shop. */
    day: date({ mode: 'string' }).notNull(),
    dailyNumber: integer('daily_number').notNull(),
    subtotal: rupiah('subtotal').notNull(),
    discount: rupiah('discount').notNull(),
    discountReason: text('discount_reason').notNull(),
    total: rupiah('total').notNull(),
    cashReceived: rupiah('cash_received').notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    unique('sales_daily_number_key').on(
      table.tenantId,
      table.day,
      table.dailyNumber,
    ),
  ],
);

/** Keeps the name, options and price as they were when sold. */
export const saleLines = pgTable(
  'sale_lines',
  {
    saleId: uuid('sale_id')
      .notNull()
      .references(() => sales.id),
    position: integer().notNull(),
    tenantId: tenantId(),
    kind: text({ enum: ['goods', 'service'] }).notNull(),
    goodsId: uuid('goods_id').references(() => goods.id),
    serviceId: uuid('service_id').references(() => services.id),
    /** Not a foreign key: a variant may be removed from the price list. */
    serviceVariantId: uuid('service_variant_id'),
    name: text().notNull(),
    paperSize: text('paper_size'),
    colour: text({ enum: ['black-and-white', 'colour'] }),
    sides: smallint().$type<1 | 2>(),
    quantity: integer().notNull(),
    unitPrice: rupiah('unit_price').notNull(),
    total: rupiah('total').notNull(),
  },
  (table) => [primaryKey({ columns: [table.saleId, table.position] })],
);

export const saleVoids = pgTable(
  'sale_voids',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** Unique: a Sale is voided once. */
    saleId: uuid('sale_id')
      .notNull()
      .unique()
      .references(() => sales.id),
    /** The session that paid the refund, which may differ from the Sale's. */
    cashSessionId: cashSessionId(),
    reason: text().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    index('sale_voids_tenant_id_idx').on(table.tenantId),
  ],
);

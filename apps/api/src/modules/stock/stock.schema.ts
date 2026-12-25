import type { StockMovementKind } from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

/** What the app keeps of every stocked item, Goods or Material. */
const stockColumns = () => ({
  /** The sum of the movements. Both change in the same transaction. */
  quantity: bigint({ mode: 'number' }).notNull().default(0),
  /** Whether the starting stock was entered. */
  started: boolean().notNull().default(false),
  lowStockLevel: bigint('low_stock_level', { mode: 'number' }),
});

/** Goods the shop holds in stock and sells. */
export const goods = pgTable(
  'goods',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    retired: boolean().notNull(),
    createdAt: createdAt(),
    ...stockColumns(),
  },
  (table) => [index('goods_tenant_id_idx').on(table.tenantId)],
);

/** What Services use up, such as paper. */
export const materials = pgTable(
  'materials',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    unit: text().notNull(),
    retired: boolean().notNull(),
    createdAt: createdAt(),
    ...stockColumns(),
  },
  (table) => [index('materials_tenant_id_idx').on(table.tenantId)],
);

/** Append-only: each change to the quantity of one item. */
export const stockMovements = pgTable(
  'stock_movements',
  {
    id: uuid().primaryKey(),
    /** The order in which movements were made. */
    seq: bigint({ mode: 'number' }).generatedAlwaysAsIdentity().notNull(),
    tenantId: tenantId(),
    goodsId: uuid('goods_id').references(() => goods.id),
    materialId: uuid('material_id').references(() => materials.id),
    kind: text().$type<StockMovementKind>().notNull(),
    /** Negative when stock goes down. */
    change: bigint({ mode: 'number' }).notNull(),
    reason: text().notNull(),
    /** What a purchase cost. `null`: not known, or not a purchase. */
    amount: rupiah('amount'),
    enteredBy: enteredBy(),
    /** The Sale, the purchase or the waste that caused it. */
    sourceId: uuid('source_id'),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    check(
      'stock_movements_one_item',
      sql`num_nonnulls(${table.goodsId}, ${table.materialId}) = 1`,
    ),
    index('stock_movements_goods_idx').on(table.goodsId, table.seq),
    index('stock_movements_material_idx').on(table.materialId, table.seq),
    index('stock_movements_source_idx').on(table.sourceId),
  ],
);

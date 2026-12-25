import type { CategoryColour, CategoryIcon, Counter } from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  type PgColumn,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { tenants } from '../auth/auth.schema.js';
import { ofMachineCounter } from '../machines/machines.schema.js';
import { goods, materials } from '../stock/stock.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

/** Groups items on the counter screen. Not an Expense category. */
export const categories = pgTable(
  'price_list_categories',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** The order they were added in, also when added at the same moment. */
    seq: integer().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    colour: text().$type<CategoryColour>().notNull(),
    icon: text().$type<CategoryIcon>().notNull(),
    retired: boolean().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique('price_list_categories_tenant_name_key').on(
      table.tenantId,
      table.name,
    ),
    // For the foreign keys that check the Tenant too.
    unique('price_list_categories_tenant_id_key').on(table.tenantId, table.id),
  ],
);

const ofCategory = (name: string, tenant: PgColumn, category: PgColumn) =>
  foreignKey({
    name,
    columns: [tenant, category],
    foreignColumns: [categories.tenantId, categories.id],
  });

export const GOODS_CATEGORY_KEY = 'goods_prices_category_fkey';
export const SERVICE_CATEGORY_KEY = 'services_category_fkey';

export const goodsPrices = pgTable(
  'goods_prices',
  {
    goodsId: uuid('goods_id')
      .primaryKey()
      .references(() => goods.id),
    tenantId: tenantId(),
    price: rupiah('price').notNull(),
    categoryId: uuid('category_id'),
  },
  (table) => [ofCategory(GOODS_CATEGORY_KEY, table.tenantId, table.categoryId)],
);

export const services = pgTable(
  'services',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    retired: boolean().notNull(),
    categoryId: uuid('category_id'),
    createdAt: createdAt(),
  },
  (table) => [
    index('services_tenant_id_idx').on(table.tenantId),
    ofCategory(SERVICE_CATEGORY_KEY, table.tenantId, table.categoryId),
  ],
);

export const VARIANT_MACHINE_KEY = 'service_variants_machine_fkey';

/** One combination of options that is for sale. */
export const serviceVariants = pgTable(
  'service_variants',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id),
    /** Keeps the Owner's order. The first one is the default. */
    position: integer().notNull(),
    paperSize: text('paper_size'),
    colour: text({ enum: ['black-and-white', 'colour'] }),
    sides: smallint().$type<1 | 2>(),
    /** The machine that does the work. All three are empty when none does. */
    machineId: uuid('machine_id'),
    counter: text().$type<Counter>(),
    /** For one unit. */
    clicks: integer(),
  },
  (table) => [
    index('service_variants_service_id_idx').on(table.serviceId),
    ofMachineCounter(
      VARIANT_MACHINE_KEY,
      table.tenantId,
      table.machineId,
      table.counter,
    ),
    check(
      'service_variants_machine_complete',
      sql`num_nonnulls(${table.machineId}, ${table.counter}, ${table.clicks}) in (0, 3)`,
    ),
  ],
);

/** Material that one unit of this variant uses up. */
export const serviceVariantMaterials = pgTable(
  'service_variant_materials',
  {
    variantId: uuid('variant_id')
      .notNull()
      .references(() => serviceVariants.id, { onDelete: 'cascade' }),
    materialId: uuid('material_id')
      .notNull()
      .references(() => materials.id),
    tenantId: tenantId(),
    quantity: integer().notNull(),
  },
  (table) => [primaryKey({ columns: [table.variantId, table.materialId] })],
);

export const servicePriceTiers = pgTable(
  'service_price_tiers',
  {
    variantId: uuid('variant_id')
      .notNull()
      .references(() => serviceVariants.id, { onDelete: 'cascade' }),
    tenantId: tenantId(),
    minQuantity: integer('min_quantity').notNull(),
    unitPrice: rupiah('unit_price').notNull(),
  },
  (table) => [primaryKey({ columns: [table.variantId, table.minQuantity] })],
);

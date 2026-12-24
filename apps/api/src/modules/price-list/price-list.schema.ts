import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { tenants } from '../auth/auth.schema.js';
import { goods, materials } from '../stock/stock.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

export const goodsPrices = pgTable('goods_prices', {
  goodsId: uuid('goods_id')
    .primaryKey()
    .references(() => goods.id),
  tenantId: tenantId(),
  price: rupiah('price').notNull(),
});

export const services = pgTable(
  'services',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    retired: boolean().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('services_tenant_id_idx').on(table.tenantId)],
);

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
  },
  (table) => [index('service_variants_service_id_idx').on(table.serviceId)],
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

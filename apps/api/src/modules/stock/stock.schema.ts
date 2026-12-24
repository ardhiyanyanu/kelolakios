import { boolean, index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createdAt } from '../../db/columns.js';
import { tenants } from '../auth/auth.schema.js';

/** Goods the shop holds in stock. Quantities and Material come in V7. */
export const goods = pgTable(
  'goods',
  {
    id: uuid().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id),
    name: text().notNull(),
    retired: boolean().notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('goods_tenant_id_idx').on(table.tenantId)],
);

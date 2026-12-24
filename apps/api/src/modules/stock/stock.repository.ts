import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import { goods } from './stock.schema.js';

type GoodsItem = Pick<typeof goods.$inferSelect, 'id' | 'name' | 'retired'>;

@Injectable()
export class StockRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  listGoods(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<GoodsItem[]> {
    return tx
      .select({ id: goods.id, name: goods.name, retired: goods.retired })
      .from(goods)
      .where(eq(goods.tenantId, tenantId))
      .orderBy(asc(goods.name), asc(goods.id));
  }

  /** `false`: the ID already exists. */
  async insertGoods(tx: Transaction, tenantId: string, item: GoodsItem) {
    const inserted = await tx
      .insert(goods)
      .values({ ...item, tenantId })
      .onConflictDoNothing()
      .returning({ id: goods.id });
    return inserted.length > 0;
  }

  /** `false`: this Tenant has no such item. */
  async updateGoods(tx: Transaction, tenantId: string, item: GoodsItem) {
    const updated = await tx
      .update(goods)
      .set({ name: item.name, retired: item.retired })
      .where(and(eq(goods.tenantId, tenantId), eq(goods.id, item.id)))
      .returning({ id: goods.id });
    return updated.length > 0;
  }
}

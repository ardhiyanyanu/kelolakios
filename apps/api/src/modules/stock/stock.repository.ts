import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  isNotNull,
  isNull,
  lt,
  lte,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { dayIn } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import { goods, materials, stockMovements } from './stock.schema.js';

type GoodsItem = Pick<typeof goods.$inferSelect, 'id' | 'name' | 'retired'>;
type Material = GoodsItem & { unit: string };
type Movement = Pick<
  typeof stockMovements.$inferSelect,
  'id' | 'kind' | 'change' | 'reason' | 'enteredBy' | 'sourceId'
> & { amount?: number };

export interface ItemRef {
  id: string;
  kind: 'goods' | 'material';
}

/** Goods have no unit of their own: they are counted in pieces. */
const GOODS_UNIT = 'buah';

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

  /** Goods and Material, by name. */
  async listItems(tenantId: string, tx: Database | Transaction = this.db) {
    const goodsRows = await tx
      .select()
      .from(goods)
      .where(eq(goods.tenantId, tenantId));
    const materialRows = await tx
      .select()
      .from(materials)
      .where(eq(materials.tenantId, tenantId));
    return [
      ...goodsRows.map((row) => ({
        ...row,
        kind: 'goods' as const,
        unit: GOODS_UNIT,
      })),
      ...materialRows.map((row) => ({ ...row, kind: 'material' as const })),
    ].sort((a, b) => a.name.localeCompare(b.name, 'id'));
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

  async insertMaterial(tenantId: string, item: Material) {
    await this.db
      .insert(materials)
      .values({ ...item, tenantId })
      .onConflictDoNothing();
  }

  async updateMaterial(tenantId: string, item: Material) {
    await this.db
      .update(materials)
      .set({ name: item.name, unit: item.unit, retired: item.retired })
      .where(and(eq(materials.tenantId, tenantId), eq(materials.id, item.id)));
  }

  /** Does nothing when this Tenant has no such item. */
  async saveLowLevel(
    tenantId: string,
    id: string,
    lowStockLevel: number | null,
  ) {
    for (const table of [goods, materials]) {
      await this.db
        .update(table)
        .set({ lowStockLevel })
        .where(and(eq(table.tenantId, tenantId), eq(table.id, id)));
    }
  }

  /** Finds the item and lets no one else change it in the meantime. */
  async lockItem(tx: Transaction, tenantId: string, id: string) {
    for (const [kind, table] of [
      ['goods', goods],
      ['material', materials],
    ] as const) {
      const [item] = await tx
        .select({
          id: table.id,
          name: table.name,
          quantity: table.quantity,
          started: table.started,
        })
        .from(table)
        .where(and(eq(table.tenantId, tenantId), eq(table.id, id)))
        .for('update');
      if (item) {
        return { ...item, kind };
      }
    }
    return undefined;
  }

  async markStarted(tx: Transaction, tenantId: string, item: ItemRef) {
    const table = item.kind === 'goods' ? goods : materials;
    await tx
      .update(table)
      .set({ started: true })
      .where(and(eq(table.tenantId, tenantId), eq(table.id, item.id)));
  }

  /** Records a movement and changes the quantity. `false`: the ID exists. */
  async move(
    tx: Transaction,
    tenantId: string,
    item: ItemRef,
    movement: Movement,
  ) {
    const inserted = await tx
      .insert(stockMovements)
      .values({
        ...movement,
        tenantId,
        goodsId: item.kind === 'goods' ? item.id : null,
        materialId: item.kind === 'material' ? item.id : null,
      })
      .onConflictDoNothing()
      .returning({ id: stockMovements.id });
    if (inserted.length === 0) {
      return false;
    }
    const table = item.kind === 'goods' ? goods : materials;
    await tx
      .update(table)
      .set({ quantity: sql`${table.quantity} + ${movement.change}` })
      .where(and(eq(table.tenantId, tenantId), eq(table.id, item.id)));
    return true;
  }

  async movementExists(tx: Transaction, tenantId: string, id: string) {
    const found = await tx
      .select({ id: stockMovements.id })
      .from(stockMovements)
      .where(
        and(eq(stockMovements.tenantId, tenantId), eq(stockMovements.id, id)),
      );
    return found.length > 0;
  }

  /** What a Sale, a purchase or waste did to the stock. */
  listBySource(
    tx: Transaction,
    tenantId: string,
    sourceId: string,
    kind: Movement['kind'],
  ) {
    return tx
      .select({
        goodsId: stockMovements.goodsId,
        materialId: stockMovements.materialId,
        change: stockMovements.change,
      })
      .from(stockMovements)
      .where(
        and(
          eq(stockMovements.tenantId, tenantId),
          eq(stockMovements.sourceId, sourceId),
          eq(stockMovements.kind, kind),
        ),
      );
  }

  /**
   * What Material cost, oldest first, up to a day. Without purchases that are
   * voided or whose lines have no amount.
   */
  materialCosts(tenantId: string, until: string, timeZone: string) {
    const voids = alias(stockMovements, 'voids');
    const day = dayIn(stockMovements.createdAt, timeZone);
    return this.db
      .select({
        materialId: sql<string>`${stockMovements.materialId}`,
        day,
        quantity: stockMovements.change,
        amount: sql<number>`${stockMovements.amount}`.mapWith(Number),
      })
      .from(stockMovements)
      .leftJoin(
        voids,
        and(
          eq(voids.sourceId, stockMovements.sourceId),
          eq(voids.materialId, stockMovements.materialId),
          eq(voids.kind, 'purchase-void'),
        ),
      )
      .where(
        and(
          eq(stockMovements.tenantId, tenantId),
          eq(stockMovements.kind, 'purchase'),
          isNotNull(stockMovements.materialId),
          isNotNull(stockMovements.amount),
          isNull(voids.id),
          lte(day, until),
        ),
      )
      .orderBy(asc(stockMovements.seq));
  }

  /** Newest first. */
  listMovements(
    tenantId: string,
    item: ItemRef,
    before: number | undefined,
    limit: number,
  ) {
    const column =
      item.kind === 'goods' ? stockMovements.goodsId : stockMovements.materialId;
    return this.db
      .select()
      .from(stockMovements)
      .where(
        and(
          eq(stockMovements.tenantId, tenantId),
          eq(column, item.id),
          before === undefined ? undefined : lt(stockMovements.seq, before),
        ),
      )
      .orderBy(desc(stockMovements.seq))
      .limit(limit);
  }
}

import { randomUUID } from 'node:crypto';
import {
  type AdjustStock,
  type CreateMaterial,
  type CreatePurchase,
  type Expense,
  SHOP_TIME_ZONE,
  type StartStock,
  type StockItem,
  type StockMovementKind,
  type StockMovementPage,
  type VoidInput,
} from '@kelolakios/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { ExpensesService } from '../expenses/expenses.service.js';
import { StockRepository } from './stock.repository.js';

const PAGE_SIZE = 50;

export interface GoodsItem {
  id: string;
  name: string;
  retired: boolean;
}

@Injectable()
export class StockService {
  constructor(
    private readonly repository: StockRepository,
    private readonly expenses: ExpensesService,
    private readonly transactions: TransactionRunner,
  ) {}

  listGoods(tenantId: string, tx?: Transaction): Promise<GoodsItem[]> {
    return this.repository.listGoods(tenantId, tx);
  }

  /** `false`: the ID already exists. */
  createGoods(tx: Transaction, tenantId: string, item: GoodsItem) {
    return this.repository.insertGoods(tx, tenantId, pick(item));
  }

  /** `false`: this Tenant has no such item. */
  updateGoods(tx: Transaction, tenantId: string, item: GoodsItem) {
    return this.repository.updateGoods(tx, tenantId, pick(item));
  }

  /** Goods and Material, with retired items. */
  async listItems(tenantId: string, tx?: Transaction): Promise<StockItem[]> {
    const rows = await this.repository.listItems(tenantId, tx);
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      name: row.name,
      unit: row.unit,
      retired: row.retired,
      quantity: row.quantity,
      started: row.started,
      lowStockLevel: row.lowStockLevel,
    }));
  }

  async createMaterial(tenantId: string, input: CreateMaterial) {
    await this.repository.insertMaterial(tenantId, input);
    const item = await this.findItem(tenantId, input.id);
    if (!item) {
      throw new ConflictException('ID sudah dipakai.');
    }
    return item;
  }

  async updateMaterial(tenantId: string, input: CreateMaterial) {
    await this.repository.updateMaterial(tenantId, input);
    const item = await this.findItem(tenantId, input.id);
    if (item?.kind !== 'material') {
      throw new NotFoundException('Bahan tidak ditemukan.');
    }
    return item;
  }

  async saveLowLevel(
    tenantId: string,
    id: string,
    lowStockLevel: number | null,
  ) {
    await this.repository.saveLowLevel(tenantId, id, lowStockLevel);
    return this.getItem(tenantId, id);
  }

  async listMovements(
    tenantId: string,
    itemId: string,
    before?: number,
  ): Promise<StockMovementPage> {
    const item = await this.getItem(tenantId, itemId);
    const rows = await this.repository.listMovements(
      tenantId,
      item,
      before,
      PAGE_SIZE + 1,
    );
    return {
      movements: rows.slice(0, PAGE_SIZE).map((row) => ({
        id: row.id,
        seq: row.seq,
        kind: row.kind,
        change: row.change,
        reason: row.reason,
        enteredBy: row.enteredBy,
        createdAt: row.createdAt.toISOString(),
      })),
      hasMore: rows.length > PAGE_SIZE,
    };
  }

  /** Makes the quantity what was counted, whatever was recorded before. */
  async start(
    tenantId: string,
    itemId: string,
    input: StartStock,
    enteredBy: string,
  ): Promise<StockItem> {
    await this.transactions.run(async (tx) => {
      const item = await this.lockItem(tx, tenantId, itemId);
      if (await this.repository.movementExists(tx, tenantId, input.id)) {
        return;
      }
      if (item.started) {
        throw new ConflictException(
          'Stok awal sudah diisi. Pakai penyesuaian untuk mengubahnya.',
        );
      }
      await this.repository.markStarted(tx, tenantId, item);
      await this.move(tx, tenantId, item, {
        id: input.id,
        kind: 'start',
        change: input.quantity - item.quantity,
        reason: '',
        enteredBy,
        sourceId: null,
      });
    });
    return this.getItem(tenantId, itemId);
  }

  async adjust(
    tenantId: string,
    itemId: string,
    input: AdjustStock,
    enteredBy: string,
  ): Promise<StockItem> {
    await this.transactions.run(async (tx) => {
      const item = await this.lockItem(tx, tenantId, itemId);
      if (await this.repository.movementExists(tx, tenantId, input.id)) {
        return;
      }
      await this.move(tx, tenantId, item, {
        ...input,
        kind: 'adjustment',
        enteredBy,
        sourceId: null,
      });
    });
    return this.getItem(tenantId, itemId);
  }

  /** Raises the stock and records what was paid as an Expense. */
  receive(
    tenantId: string,
    input: CreatePurchase,
    enteredBy: string,
  ): Promise<Expense> {
    return this.transactions.run(async (tx) => {
      const items = new Map(
        (await this.listItems(tenantId, tx)).map((item) => [item.id, item]),
      );
      const description = input.lines.map(({ itemId, quantity }) => {
        const item = items.get(itemId);
        if (!item) {
          throw new NotFoundException('Barang atau bahan tidak ditemukan.');
        }
        return `${item.name} ${quantity} ${item.unit}`;
      });
      const isNew = await this.expenses.createPurchase(tx, tenantId, {
        id: input.id,
        enteredBy,
        description:
          description.join(', ') + (input.note ? ` (${input.note})` : ''),
        amount: input.lines.reduce((sum, line) => sum + line.amount, 0),
        fromDrawer: input.fromDrawer,
      });
      if (isNew) {
        await this.moveAll(tx, tenantId, {
          kind: 'purchase',
          sourceId: input.id,
          reason: input.note,
          enteredBy,
          changes: new Map(input.lines.map((l) => [l.itemId, l.quantity])),
          amounts: new Map(input.lines.map((l) => [l.itemId, l.amount])),
        });
      }
      return this.expenses.get(tx, tenantId, input.id);
    });
  }

  /** Takes the stock off again and cancels the Expense. */
  voidPurchase(
    tenantId: string,
    purchaseId: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<Expense> {
    return this.transactions.run(async (tx) => {
      if (
        await this.expenses.voidPurchase(tx, tenantId, purchaseId, {
          ...input,
          enteredBy,
        })
      ) {
        await this.reverse(tx, tenantId, {
          of: 'purchase',
          kind: 'purchase-void',
          sourceId: purchaseId,
          reason: input.reason,
          enteredBy,
        });
      }
      return this.expenses.get(tx, tenantId, purchaseId);
    });
  }

  /** Takes off what a Sale used. Stock may go below zero. */
  async takeForSale(
    tx: Transaction,
    tenantId: string,
    saleId: string,
    used: Map<string, number>,
    enteredBy: string,
  ) {
    await this.moveAll(tx, tenantId, {
      kind: 'sale',
      sourceId: saleId,
      reason: '',
      enteredBy,
      changes: new Map([...used].map(([id, quantity]) => [id, -quantity])),
    });
  }

  /** Puts back exactly what the Sale took, also when its recipe has changed. */
  async returnFromSale(
    tx: Transaction,
    tenantId: string,
    saleId: string,
    reason: string,
    enteredBy: string,
  ) {
    await this.reverse(tx, tenantId, {
      of: 'sale',
      kind: 'sale-void',
      sourceId: saleId,
      reason,
      enteredBy,
    });
  }

  /** Takes off the sheets that a machine wasted. */
  async takeWaste(
    tx: Transaction,
    tenantId: string,
    waste: {
      sourceId: string;
      materialId: string;
      sheets: number;
      enteredBy: string;
    },
  ) {
    await this.moveAll(tx, tenantId, {
      kind: 'waste',
      sourceId: waste.sourceId,
      reason: '',
      enteredBy: waste.enteredBy,
      changes: new Map([[waste.materialId, -waste.sheets]]),
    });
  }

  /** Puts the sheets back when the number or a reading was wrong. */
  async returnWaste(
    tx: Transaction,
    tenantId: string,
    sourceId: string,
    reason: string,
    enteredBy: string,
  ) {
    await this.reverse(tx, tenantId, {
      of: 'waste',
      kind: 'waste-void',
      sourceId,
      reason,
      enteredBy,
    });
  }

  /** What Material cost, oldest first, up to and including a day. */
  materialCosts(tenantId: string, until: string) {
    return this.repository.materialCosts(tenantId, until, SHOP_TIME_ZONE);
  }

  private async reverse(
    tx: Transaction,
    tenantId: string,
    {
      of,
      ...movement
    }: Omit<
      Parameters<StockService['moveAll']>[2],
      'changes' | 'amounts'
    > & {
      of: StockMovementKind;
    },
  ) {
    const made = await this.repository.listBySource(
      tx,
      tenantId,
      movement.sourceId,
      of,
    );
    await this.moveAll(tx, tenantId, {
      ...movement,
      changes: new Map(
        made.map((m) => [(m.goodsId ?? m.materialId)!, -m.change]),
      ),
    });
  }

  private async moveAll(
    tx: Transaction,
    tenantId: string,
    {
      changes,
      amounts,
      ...movement
    }: {
      kind: StockMovementKind;
      sourceId: string;
      reason: string;
      enteredBy: string;
      changes: Map<string, number>;
      /** What was paid, for a purchase. */
      amounts?: Map<string, number>;
    },
  ) {
    // Always in the same order, so that two requests never wait for each other.
    for (const itemId of [...changes.keys()].toSorted()) {
      const item = await this.lockItem(tx, tenantId, itemId);
      await this.move(tx, tenantId, item, {
        ...movement,
        id: randomUUID(),
        change: changes.get(itemId)!,
        amount: amounts?.get(itemId),
      });
    }
  }

  private async move(...args: Parameters<StockRepository['move']>) {
    if (!(await this.repository.move(...args))) {
      throw new ConflictException('ID sudah dipakai.');
    }
  }

  private async lockItem(tx: Transaction, tenantId: string, id: string) {
    const item = await this.repository.lockItem(tx, tenantId, id);
    if (!item) {
      throw new NotFoundException('Barang atau bahan tidak ditemukan.');
    }
    return item;
  }

  private async findItem(tenantId: string, id: string) {
    return (await this.listItems(tenantId)).find((item) => item.id === id);
  }

  private async getItem(tenantId: string, id: string): Promise<StockItem> {
    const item = await this.findItem(tenantId, id);
    if (!item) {
      throw new NotFoundException('Barang atau bahan tidak ditemukan.');
    }
    return item;
  }
}

/** Callers may pass more, such as the price, which is not stock's to store. */
function pick({ id, name, retired }: GoodsItem): GoodsItem {
  return { id, name, retired };
}

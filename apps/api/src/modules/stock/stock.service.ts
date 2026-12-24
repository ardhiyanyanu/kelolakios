import { Injectable } from '@nestjs/common';
import type { Transaction } from '../../db/transaction.js';
import { StockRepository } from './stock.repository.js';

export interface GoodsItem {
  id: string;
  name: string;
  retired: boolean;
}

@Injectable()
export class StockService {
  constructor(private readonly repository: StockRepository) {}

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
}

/** Callers may pass more, such as the price, which is not stock's to store. */
function pick({ id, name, retired }: GoodsItem): GoodsItem {
  return { id, name, retired };
}

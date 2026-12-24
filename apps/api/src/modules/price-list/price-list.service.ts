import {
  type CreateGoods,
  type CreateService,
  type Goods,
  type PriceList,
  type SaveGoods,
  type SaveService,
  type Service,
} from '@kelolakios/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { StockService } from '../stock/stock.service.js';
import { PriceListRepository } from './price-list.repository.js';

@Injectable()
export class PriceListService {
  constructor(
    private readonly repository: PriceListRepository,
    private readonly stock: StockService,
    private readonly transactions: TransactionRunner,
  ) {}

  /** Includes retired items, which are marked. */
  async getPriceList(tenantId: string, tx?: Transaction): Promise<PriceList> {
    return {
      services: await this.repository.listServices(tenantId, tx),
      goods: await this.listGoods(tenantId, tx),
    };
  }

  createGoods(tenantId: string, input: CreateGoods): Promise<Goods> {
    return this.transactions.run(async (tx) => {
      if (await this.stock.createGoods(tx, tenantId, input)) {
        await this.repository.saveGoodsPrice(
          tx,
          tenantId,
          input.id,
          input.price,
        );
      }
      const goods = await this.listGoods(tenantId, tx);
      return existing(goods, input.id);
    });
  }

  updateGoods(tenantId: string, id: string, input: SaveGoods): Promise<Goods> {
    return this.transactions.run(async (tx) => {
      if (!(await this.stock.updateGoods(tx, tenantId, { id, ...input }))) {
        throw new NotFoundException('Barang tidak ditemukan.');
      }
      await this.repository.saveGoodsPrice(tx, tenantId, id, input.price);
      return { id, ...input };
    });
  }

  createService(tenantId: string, input: CreateService): Promise<Service> {
    return this.transactions.run(async (tx) => {
      const { variants, ...service } = input;
      if (await this.repository.insertService(tx, tenantId, service)) {
        await this.saveVariants(tx, tenantId, input.id, variants);
      }
      const services = await this.repository.listServices(tenantId, tx);
      return existing(services, input.id);
    });
  }

  updateService(
    tenantId: string,
    id: string,
    input: SaveService,
  ): Promise<Service> {
    return this.transactions.run(async (tx) => {
      const { variants, ...service } = input;
      const found = await this.repository.updateService(tx, tenantId, {
        id,
        ...service,
      });
      if (!found) {
        throw new NotFoundException('Layanan tidak ditemukan.');
      }
      await this.saveVariants(tx, tenantId, id, variants);
      return { id, ...input };
    });
  }

  private async saveVariants(
    tx: Transaction,
    tenantId: string,
    serviceId: string,
    variants: Service['variants'],
  ) {
    const items = await this.stock.listItems(tenantId, tx);
    const known = new Set(
      items.filter((item) => item.kind === 'material').map((item) => item.id),
    );
    if (variants.some((v) => v.materials.some((m) => !known.has(m.materialId)))) {
      throw new NotFoundException('Bahan tidak ditemukan.');
    }
    const saved = await this.repository.replaceVariants(
      tx,
      tenantId,
      serviceId,
      variants,
    );
    if (!saved) {
      throw new ConflictException('ID harga sudah dipakai.');
    }
  }

  private async listGoods(
    tenantId: string,
    tx?: Transaction,
  ): Promise<Goods[]> {
    const items = await this.stock.listGoods(tenantId, tx);
    const prices = await this.repository.goodsPrices(tenantId, tx);
    // An item added between the two queries has no price here yet.
    return items.flatMap((item) => {
      const price = prices.get(item.id);
      return price === undefined ? [] : [{ ...item, price }];
    });
  }
}

/** The record that a create request made, now or the first time it was sent. */
function existing<T extends { id: string }>(records: T[], id: string): T {
  const record = records.find((candidate) => candidate.id === id);
  if (!record) {
    throw new ConflictException('ID sudah dipakai.');
  }
  return record;
}

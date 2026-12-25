import { randomUUID } from 'node:crypto';
import {
  type Category,
  type CreateCategory,
  type CreateGoods,
  type CreateService,
  type Goods,
  type PriceList,
  type SaveCategory,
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

const STARTER_CATEGORIES: Omit<Category, 'id' | 'retired'>[] = [
  { name: 'Fotokopi', colour: 'blue', icon: 'copy' },
  { name: 'Cetak', colour: 'green', icon: 'printer' },
  { name: 'Jilid & Laminating', colour: 'orange', icon: 'book' },
  { name: 'Barang', colour: 'red', icon: 'pen' },
];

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
      categories: await this.listCategories(tenantId, tx),
      services: await this.repository.listServices(tenantId, tx),
      goods: await this.listGoods(tenantId, tx),
    };
  }

  async createCategory(
    tenantId: string,
    input: CreateCategory,
  ): Promise<Category> {
    // Otherwise a first Category of their own would replace the starter list.
    await this.listCategories(tenantId);
    await this.repository.insertCategories(tenantId, [input]);
    const all = await this.listCategories(tenantId);
    const saved = all.find((category) => category.id === input.id);
    if (!saved) {
      throw new ConflictException('Nama kategori sudah dipakai.');
    }
    return saved;
  }

  async updateCategory(
    tenantId: string,
    id: string,
    input: SaveCategory,
  ): Promise<Category> {
    if (await this.repository.categoryNameIsTaken(tenantId, input.name, id)) {
      throw new ConflictException('Nama kategori sudah dipakai.');
    }
    const category = { id, ...input };
    if (!(await this.repository.updateCategory(tenantId, category))) {
      throw noCategory();
    }
    return category;
  }

  createGoods(tenantId: string, input: CreateGoods): Promise<Goods> {
    return this.transactions.run(async (tx) => {
      if (await this.stock.createGoods(tx, tenantId, input)) {
        await this.savePrice(tx, tenantId, input.id, input);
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
      await this.savePrice(tx, tenantId, id, input);
      return { id, ...input };
    });
  }

  createService(tenantId: string, input: CreateService): Promise<Service> {
    return this.transactions.run(async (tx) => {
      const { variants, ...service } = input;
      const answer = await this.repository.insertService(
        tx,
        tenantId,
        service,
      );
      if (answer === 'no-category') throw noCategory();
      if (answer === 'saved') {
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
      const answer = await this.repository.updateService(tx, tenantId, {
        id,
        ...service,
      });
      if (answer === 'no-category') throw noCategory();
      if (answer === 'not-found') {
        throw new NotFoundException('Layanan tidak ditemukan.');
      }
      await this.saveVariants(tx, tenantId, id, variants);
      return { id, ...input };
    });
  }

  /** A Tenant without any gets the starter list. */
  private async listCategories(
    tenantId: string,
    tx?: Transaction,
  ): Promise<Category[]> {
    const categories = await this.repository.listCategories(tenantId, tx);
    if (categories.length > 0) return categories;
    await this.repository.insertCategories(
      tenantId,
      STARTER_CATEGORIES.map((category) => ({
        ...category,
        id: randomUUID(),
        retired: false,
      })),
      tx,
    );
    return this.repository.listCategories(tenantId, tx);
  }

  private async savePrice(
    tx: Transaction,
    tenantId: string,
    goodsId: string,
    price: Pick<Goods, 'price' | 'categoryId'>,
  ) {
    if (
      !(await this.repository.saveGoodsPrice(tx, tenantId, goodsId, price))
    ) {
      throw noCategory();
    }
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
    if (saved === 'id-taken') {
      throw new ConflictException('ID harga sudah dipakai.');
    }
    if (saved === 'no-machine') {
      throw new NotFoundException('Mesin atau penghitungnya tidak ditemukan.');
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
      return price ? [{ ...item, ...price }] : [];
    });
  }
}

const noCategory = () => new NotFoundException('Kategori tidak ditemukan.');

/** The record that a create request made, now or the first time it was sent. */
function existing<T extends { id: string }>(records: T[], id: string): T {
  const record = records.find((candidate) => candidate.id === id);
  if (!record) {
    throw new ConflictException('ID sudah dipakai.');
  }
  return record;
}

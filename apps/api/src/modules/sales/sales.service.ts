import {
  calculateGoodsPrice,
  calculatePrice,
  calculateSaleTotals,
  type CreateSale,
  type DayRange,
  type PriceList,
  type Sale,
  type SaleLine,
  type SaleLineInput,
  shareDiscount,
  SHOP_TIME_ZONE,
  shopToday,
  type VoidInput,
} from '@kelolakios/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionRunner } from '../../db/transaction.js';
import { CashSessionService } from '../cash-session/cash-session.service.js';
import { PriceListService } from '../price-list/price-list.service.js';
import { StockService } from '../stock/stock.service.js';
import { SalesRepository } from './sales.repository.js';

type StoredSale = Awaited<ReturnType<SalesRepository['listByDay']>>[number];

@Injectable()
export class SalesService {
  constructor(
    private readonly repository: SalesRepository,
    private readonly priceList: PriceListService,
    private readonly stock: StockService,
    private readonly cashSession: CashSessionService,
    private readonly transactions: TransactionRunner,
  ) {}

  async listByDay(tenantId: string, day: string): Promise<Sale[]> {
    const stored = await this.repository.listByDay(tenantId, day);
    return stored.map(toSale);
  }

  /** Sales by day, with those that were voided later. */
  totalsByDay(tenantId: string, range: DayRange) {
    return this.repository.totalsByDay(tenantId, range);
  }

  /** What was given back, by the day of the Void. */
  voidsByDay(tenantId: string, range: DayRange) {
    return this.repository.voidsByDay(tenantId, range, SHOP_TIME_ZONE);
  }

  /**
   * Clicks that were sold on a machine, by the interval between these times. 1
   * is from the first time to the second.
   */
  async clicksBetween(tenantId: string, machineId: string, times: Date[]) {
    return times.length < 2
      ? []
      : this.repository.clicksBetween(tenantId, machineId, times);
  }

  /** What each machine brought in, by day. Without Sales that are voided. */
  machineRevenue(tenantId: string, range: DayRange) {
    return this.repository.machineRevenue(tenantId, range);
  }

  /** What each machine used up, by day. Without Sales that are voided. */
  machineMaterials(tenantId: string, range: DayRange) {
    return this.repository.machineMaterials(tenantId, range);
  }

  create(
    tenantId: string,
    input: CreateSale,
    enteredBy: string,
  ): Promise<Sale> {
    return this.transactions.run(async (tx) => {
      const before = await this.repository.findById(tx, tenantId, input.id);
      if (before) {
        return sentAgain(before, input);
      }

      const cashSessionId = await this.cashSession.lockOpen(tx, tenantId);
      // The same request, sent twice at once, waited for the lock.
      const meanwhile = await this.repository.findById(tx, tenantId, input.id);
      if (meanwhile) {
        return sentAgain(meanwhile, input);
      }

      const priceList = await this.priceList.getPriceList(tenantId, tx);
      const lines = input.lines.map((line) => priceLine(priceList, line));
      const { subtotal, total, change } = calculateSaleTotals(
        lines.map((line) => line.total),
        input.discount,
        input.cashReceived,
      );
      if (total < 0) {
        throw new BadRequestException('Diskon melebihi subtotal.');
      }
      if (total !== input.total) {
        throw new ConflictException(
          'Harga sudah berubah. Periksa lagi pesanan ini.',
        );
      }
      if (change < 0) {
        throw new BadRequestException('Uang yang diterima kurang.');
      }

      const revenues = shareDiscount(
        lines.map((line) => line.total),
        input.discount,
      );
      const day = shopToday();
      const inserted = await this.repository.insertSale(
        tx,
        tenantId,
        {
          id: input.id,
          cashSessionId,
          day,
          dailyNumber: await this.repository.nextDailyNumber(tx, tenantId, day),
          subtotal,
          discount: input.discount,
          discountReason: input.discountReason,
          total,
          cashReceived: input.cashReceived,
          enteredBy,
        },
        lines.map(({ machine, ...line }, i) => ({
          ...line,
          ...(machine && { ...machine, revenue: revenues[i]! }),
        })),
      );
      if (!inserted) {
        throw new ConflictException('ID sudah dipakai.');
      }
      await this.cashSession.addEntry(tx, tenantId, {
        id: input.id,
        cashSessionId,
        kind: 'sale',
        amount: total,
        note: '',
        enteredBy,
      });
      await this.stock.takeForSale(
        tx,
        tenantId,
        input.id,
        stockUsed(priceList, input.lines),
        enteredBy,
      );
      return toSale((await this.repository.findById(tx, tenantId, input.id))!);
    });
  }

  /**
   * The refund leaves the drawer of the session that is open now, also when
   * the Sale belongs to a closed one. A closed session never changes.
   */
  void(
    tenantId: string,
    saleId: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<Sale> {
    return this.transactions.run(async (tx) => {
      // A repeated request is answered even when no session is open any more.
      const before = await this.repository.findById(tx, tenantId, saleId);
      if (before?.void?.id === input.id) {
        return toSale(before);
      }

      const cashSessionId = await this.cashSession.lockOpen(tx, tenantId);
      const sale = await this.repository.findById(tx, tenantId, saleId);
      if (!sale) {
        throw new NotFoundException('Transaksi tidak ditemukan.');
      }
      if (sale.void) {
        if (sale.void.id === input.id) {
          return toSale(sale);
        }
        throw new ConflictException('Transaksi ini sudah dibatalkan.');
      }

      await this.repository.insertVoid(tx, tenantId, {
        ...input,
        saleId,
        cashSessionId,
        enteredBy,
      });
      await this.cashSession.addEntry(tx, tenantId, {
        id: input.id,
        cashSessionId,
        kind: 'void',
        amount: -sale.total,
        note: input.reason,
        enteredBy,
      });
      await this.stock.returnFromSale(
        tx,
        tenantId,
        saleId,
        input.reason,
        enteredBy,
      );
      return toSale((await this.repository.findById(tx, tenantId, saleId))!);
    });
  }
}

/** Goods that were sold, and Material that the Services used, by item. */
function stockUsed(
  priceList: PriceList,
  lines: SaleLineInput[],
): Map<string, number> {
  const used = new Map<string, number>();
  const add = (id: string, quantity: number) =>
    used.set(id, (used.get(id) ?? 0) + quantity);

  for (const line of lines) {
    if (line.kind === 'goods') {
      add(line.goodsId, line.quantity);
      continue;
    }
    const variant = priceList.services
      .find((service) => service.id === line.serviceId)
      ?.variants.find(({ id }) => id === line.variantId);
    for (const { materialId, quantity } of variant?.materials ?? []) {
      add(materialId, quantity * line.quantity);
    }
  }
  return used;
}

/** Takes the price from the price list. The request only says what is sold. */
function priceLine(priceList: PriceList, input: SaleLineInput) {
  if (input.kind === 'goods') {
    const goods = priceList.goods.find((g) => g.id === input.goodsId);
    if (!goods || goods.retired) {
      throw new ConflictException('Ada barang yang tidak dijual lagi.');
    }
    return {
      ...input,
      name: goods.name,
      machine: null,
      materials: [],
      ...calculateGoodsPrice(goods, input.quantity),
    };
  }

  const service = priceList.services.find((s) => s.id === input.serviceId);
  const variant = service?.variants.find((v) => v.id === input.variantId);
  if (!service || service.retired || !variant) {
    throw new ConflictException('Ada layanan yang tidak dijual lagi.');
  }
  return {
    kind: input.kind,
    serviceId: service.id,
    serviceVariantId: variant.id,
    name: service.name,
    paperSize: variant.paperSize,
    colour: variant.colour,
    sides: variant.sides,
    quantity: input.quantity,
    ...calculatePrice(variant.tiers, input.quantity),
    machine: variant.machine && {
      ...variant.machine,
      clicks: variant.machine.clicks * input.quantity,
    },
    materials: variant.machine
      ? variant.materials.map(({ materialId, quantity }) => ({
          materialId,
          quantity: quantity * input.quantity,
        }))
      : [],
  };
}

/** Answers a repeated request, but never hides that its content differs. */
function sentAgain(stored: StoredSale, input: CreateSale): Sale {
  const same =
    stored.total === input.total &&
    stored.discount === input.discount &&
    stored.cashReceived === input.cashReceived &&
    stored.lines.length === input.lines.length &&
    stored.lines.every((line, i) => {
      const sent = input.lines[i]!;
      return (
        line.quantity === sent.quantity &&
        (sent.kind === 'goods'
          ? line.goodsId === sent.goodsId
          : line.serviceVariantId === sent.variantId)
      );
    });
  if (!same) {
    throw new ConflictException(
      'Transaksi ini sudah tersimpan dengan isi yang berbeda. Periksa Daftar Transaksi.',
    );
  }
  return toSale(stored);
}

function toSale(stored: StoredSale): Sale {
  return {
    id: stored.id,
    number: `${stored.day.replaceAll('-', '')}-${String(stored.dailyNumber).padStart(3, '0')}`,
    enteredBy: stored.enteredBy,
    createdAt: stored.createdAt.toISOString(),
    lines: stored.lines.map(
      (line): SaleLine => ({
        kind: line.kind,
        name: line.name,
        options: {
          paperSize: line.paperSize,
          colour: line.colour,
          sides: line.sides,
        },
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        total: line.total,
        machine:
          line.machineId && line.counter && line.clicks !== null
            ? {
                machineId: line.machineId,
                counter: line.counter,
                clicks: line.clicks,
              }
            : null,
      }),
    ),
    subtotal: stored.subtotal,
    discount: stored.discount,
    discountReason: stored.discountReason,
    total: stored.total,
    cashReceived: stored.cashReceived,
    change: stored.cashReceived - stored.total,
    void: stored.void && {
      reason: stored.void.reason,
      enteredBy: stored.void.enteredBy,
      createdAt: stored.void.createdAt.toISOString(),
    },
  };
}

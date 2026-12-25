import { Readable } from 'node:stream';
import {
  type CreatePrintOrder,
  type CustomerOrder,
  formatPrintOrderNumber,
  MAX_WAITING_PER_BROWSER,
  MAX_WAITING_PER_SHOP,
  type OrderPageInfo,
  shopToday,
} from '@kelolakios/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { AuthService } from '../auth/auth.service.js';
import { CashSessionService } from '../cash-session/cash-session.service.js';
import { HEAD_BYTES, isRealFile } from './domain/file-kind.js';
import { FileStorageService } from './file-storage.service.js';
import { PrintOrdersRepository } from './print-orders.repository.js';
import { fileKey, PrintOrdersService } from './print-orders.service.js';

/**
 * What a customer does without signing in. The address decides the Tenant, and
 * the ID of an order is the secret that lets its customer follow it.
 */
@Injectable()
export class CustomerOrdersService {
  constructor(
    private readonly repository: PrintOrdersRepository,
    private readonly orders: PrintOrdersService,
    private readonly files: FileStorageService,
    private readonly auth: AuthService,
    private readonly cashSessions: CashSessionService,
    private readonly transactions: TransactionRunner,
  ) {}

  async getInfo(host: string | undefined): Promise<OrderPageInfo> {
    const tenant = await this.auth.requireTenant(host);
    return {
      shopName: tenant.name,
      open: await this.cashSessions.isOpen(tenant.id),
    };
  }

  async get(host: string | undefined, id: string): Promise<CustomerOrder> {
    const tenant = await this.auth.requireTenant(host);
    const order = await this.repository.findById(tenant.id, id);
    if (!order) {
      throw notFound();
    }
    return toCustomerOrder(order);
  }

  /** The shop sees it only after its files are uploaded and `send` is called. */
  async create(
    host: string | undefined,
    { files, ...order }: CreatePrintOrder,
  ): Promise<CustomerOrder> {
    const { id: tenantId } = await this.auth.requireTenant(host);
    return this.transactions.run(async (tx) => {
      const existing = await this.repository.findById(tenantId, order.id, tx);
      if (existing) {
        return toCustomerOrder(existing);
      }
      await this.lockOpenShop(tx, tenantId);
      await this.checkBrowser(tx, tenantId, order.browserId);
      if (
        (await this.repository.countWaitingOfShop(tx, tenantId)) >=
        MAX_WAITING_PER_SHOP
      ) {
        throw new ConflictException(
          'Antrean pesanan sedang penuh. Silakan tanya operator.',
        );
      }
      await this.repository.insert(tx, tenantId, order, files);
      const saved = await this.repository.findById(tenantId, order.id, tx);
      if (!saved) {
        throw new ConflictException('ID sudah dipakai.');
      }
      return toCustomerOrder(saved);
    });
  }

  /** `length` is what the request says. Node reads no more than that. */
  async upload(
    host: string | undefined,
    orderId: string,
    fileId: string,
    content: Readable,
    length: number,
  ): Promise<void> {
    const { id: tenantId } = await this.auth.requireTenant(host);
    const file = await this.repository.findFile(tenantId, orderId, fileId);
    if (!file) {
      throw notFound();
    }
    if (file.status !== 'uploading') {
      throw new ConflictException('Pesanan ini sudah dikirim.');
    }
    if (length !== file.size) {
      throw new BadRequestException(
        `Ukuran file ${file.name} berubah. Pilih lagi filenya.`,
      );
    }

    const chunks = content[Symbol.asyncIterator]() as AsyncIterator<Buffer>;
    const head = await readHead(chunks);
    if (!isRealFile(file.name, head)) {
      throw new BadRequestException(
        `File ${file.name} rusak atau jenisnya tidak sesuai dengan namanya.`,
      );
    }
    const key = fileKey(tenantId, orderId, fileId);
    await this.files.put(key, Readable.from(joined(head, chunks)), length);
    if (!(await this.repository.markUploaded(tenantId, orderId, fileId))) {
      // The order was cancelled during the upload.
      await this.files.delete([key]);
      throw notFound();
    }
  }

  /** Gives the order its number and shows it to the shop. */
  async send(host: string | undefined, id: string): Promise<CustomerOrder> {
    const { id: tenantId } = await this.auth.requireTenant(host);
    return this.transactions.run(async (tx) => {
      const found = await this.repository.findById(tenantId, id, tx);
      if (!found) {
        throw notFound();
      }
      if (found.status !== 'uploading') {
        return toCustomerOrder(found);
      }
      await this.lockOpenShop(tx, tenantId);
      const order = await this.repository.lock(tx, tenantId, id);
      if (!order) {
        throw notFound();
      }
      if (order.status !== 'uploading') {
        return toCustomerOrder(order);
      }
      await this.checkBrowser(tx, tenantId, order.browserId);
      const files = await this.repository.listFiles(tenantId, id, tx);
      if (files.some((file) => !file.uploaded)) {
        throw new ConflictException('Belum semua file terunggah.');
      }
      const day = shopToday();
      return toCustomerOrder(
        await this.repository.update(tx, tenantId, id, {
          status: 'waiting',
          day,
          dailyNumber: await this.repository.nextDailyNumber(tx, tenantId, day),
          sentAt: new Date(),
        }),
      );
    });
  }

  /** Only until the operator takes it. */
  async cancel(host: string | undefined, id: string): Promise<void> {
    const { id: tenantId } = await this.auth.requireTenant(host);
    await this.transactions.run(async (tx) => {
      const order = await this.repository.lock(tx, tenantId, id);
      if (!order) return;
      if (order.status === 'taken' || order.status === 'done') {
        throw new ConflictException(
          'Pesanan ini sudah dikerjakan. Silakan bicara dengan operator.',
        );
      }
      await this.orders.deleteLocked(tx, tenantId, id);
    });
  }

  /**
   * The lock on the Cash Session also makes orders of one shop go one at a
   * time, so that the limits hold when many are sent at once.
   */
  private async lockOpenShop(tx: Transaction, tenantId: string) {
    if ((await this.cashSessions.lockOpenIfAny(tx, tenantId)) === undefined) {
      throw new ConflictException(
        'Toko sedang tutup, jadi pesanan belum bisa dikirim.',
      );
    }
  }

  private async checkBrowser(
    tx: Transaction,
    tenantId: string,
    browserId: string,
  ) {
    const waiting = await this.repository.countWaitingOfBrowser(
      tx,
      tenantId,
      browserId,
    );
    if (waiting >= MAX_WAITING_PER_BROWSER) {
      throw new ConflictException(
        `Anda sudah punya ${MAX_WAITING_PER_BROWSER} pesanan yang menunggu. Sebutkan nomornya ke operator dulu.`,
      );
    }
  }
}

const notFound = () =>
  new NotFoundException('Pesanan ini sudah dihapus. Silakan tanya operator.');

function toCustomerOrder(order: {
  id: string;
  dailyNumber: number | null;
  status: CustomerOrder['status'];
}): CustomerOrder {
  return {
    id: order.id,
    number:
      order.dailyNumber === null
        ? null
        : formatPrintOrderNumber(order.dailyNumber),
    status: order.status,
  };
}

async function readHead(chunks: AsyncIterator<Buffer>): Promise<Buffer> {
  let head: Buffer = Buffer.alloc(0);
  while (head.length < HEAD_BYTES) {
    const next = await chunks.next();
    if (next.done) break;
    head = Buffer.concat([head, next.value]);
  }
  return head;
}

/** The part that was read already, then the rest. */
async function* joined(head: Buffer, rest: AsyncIterator<Buffer>) {
  yield head;
  for (;;) {
    const next = await rest.next();
    if (next.done) return;
    yield next.value;
  }
}

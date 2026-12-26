import type { Readable } from 'node:stream';
import {
  formatPrintOrderNumber,
  type PrintOrder,
  type PrintOrderStatus,
  type PrintOrderSummary,
  shopToday,
} from '@kelolakios/shared';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { FileStorageService } from './file-storage.service.js';
import { PrintOrdersRepository } from './print-orders.repository.js';

const CLEANING_INTERVAL_MS = 10 * 60_000;
/** An upload that takes longer was given up. */
const UPLOAD_LIMIT_MS = 60 * 60_000;

type OrderRow = NonNullable<
  Awaited<ReturnType<PrintOrdersRepository['findById']>>
>;

export const fileKey = (tenantId: string, orderId: string, fileId: string) =>
  `${tenantId}/${orderId}/${fileId}`;

/** What the shop does with Print Orders. */
@Injectable()
export class PrintOrdersService implements OnModuleDestroy {
  private readonly logger = new Logger(PrintOrdersService.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly repository: PrintOrdersRepository,
    private readonly files: FileStorageService,
    private readonly transactions: TransactionRunner,
  ) {}

  async list(tenantId: string): Promise<PrintOrderSummary[]> {
    const rows = await this.repository.listSent(tenantId);
    return rows.map((row) => toSummary(row.order, row.fileCount));
  }

  /** Refused while it waits: the user must take it first. */
  async get(tenantId: string, id: string): Promise<PrintOrder> {
    const order = await this.repository.findById(tenantId, id);
    requireTaken(order?.status);
    const files = await this.repository.listFiles(tenantId, id);
    return {
      ...toSummary(order!, files.length),
      phone: order!.phone,
      note: order!.note,
      files: files.map((file) => ({
        id: file.id,
        name: file.name,
        size: file.size,
        colour: file.colour,
        paper: file.paper,
        paperSize: file.paperSize,
        sides: file.sides,
        copies: file.copies,
      })),
    };
  }

  async openFile(
    tenantId: string,
    orderId: string,
    fileId: string,
  ): Promise<{ name: string; size: number; content: Readable }> {
    const file = await this.repository.findFile(tenantId, orderId, fileId);
    requireTaken(file?.status);
    const content = await this.files.get(fileKey(tenantId, orderId, fileId));
    if (!content) {
      throw notFound();
    }
    return { name: file!.name, size: file!.size, content };
  }

  async move(
    tenantId: string,
    id: string,
    to: PrintOrderStatus,
    username: string,
  ): Promise<void> {
    await this.transactions.run(async (tx) => {
      const order = await this.repository.lock(tx, tenantId, id);
      if (!order || order.status === 'uploading') {
        throw notFound();
      }
      if (to === 'taken' && order.status === 'taken') {
        // The same request, sent twice.
        if (order.takenBy === username) return;
        throw new ConflictException(
          `Pesanan ini sudah diambil ${order.takenBy}.`,
        );
      }
      if (order.status === to) return;
      const allowed =
        to === 'taken' ? order.status === 'waiting' : order.status === 'taken';
      if (!allowed) {
        throw new ConflictException(
          order.status === 'done'
            ? 'Pesanan ini sudah selesai.'
            : 'Ambil dulu pesanan ini.',
        );
      }
      await this.repository.update(tx, tenantId, id, {
        status: to,
        takenBy: to === 'waiting' ? null : (order.takenBy ?? username),
      });
    });
  }

  /** Does nothing when it is deleted already. */
  async delete(tenantId: string, id: string): Promise<void> {
    await this.transactions.run(async (tx) => {
      if (await this.repository.lock(tx, tenantId, id)) {
        await this.deleteLocked(tx, tenantId, id);
      }
    });
  }

  /**
   * The files go first. When that fails, the order stays and can be deleted
   * again, so that no file is left without an order.
   */
  async deleteLocked(tx: Transaction, tenantId: string, id: string) {
    const files = await this.repository.listFiles(tenantId, id, tx);
    await this.files.delete(files.map((f) => fileKey(tenantId, id, f.id)));
    await this.repository.delete(tx, tenantId, id);
  }

  /** Now and every few minutes. Also catches up after the API was stopped. */
  startDeletingOld(): void {
    const run = () =>
      void this.deleteOld().catch((error: unknown) =>
        this.logger.error('Could not look for old Print Orders', error),
      );
    run();
    this.timer = setInterval(run, CLEANING_INTERVAL_MS);
  }

  /** Orders of the days before today, and uploads that were given up. */
  async deleteOld(): Promise<void> {
    const old = await this.repository.listOld(
      shopToday(),
      new Date(Date.now() - UPLOAD_LIMIT_MS),
    );
    for (const { tenantId, id } of old) {
      try {
        await this.delete(tenantId, id);
      } catch (error) {
        // The next run tries again.
        this.logger.error(`Could not delete Print Order ${id}`, error);
      }
    }
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}

const notFound = () =>
  new NotFoundException('Pesanan tidak ditemukan. Mungkin sudah dihapus.');

function requireTaken(status: OrderRow['status'] | undefined) {
  if (status === undefined || status === 'uploading') {
    throw notFound();
  }
  if (status === 'waiting') {
    throw new ConflictException('Ambil dulu pesanan ini.');
  }
}

function toSummary(order: OrderRow, fileCount: number): PrintOrderSummary {
  return {
    id: order.id,
    // Set for every order that was sent.
    number: formatPrintOrderNumber(order.dailyNumber!),
    customerName: order.customerName,
    status: order.status as PrintOrderStatus,
    takenBy: order.takenBy,
    sentAt: order.sentAt!.toISOString(),
    fileCount,
  };
}

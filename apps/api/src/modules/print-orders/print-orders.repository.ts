import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  count,
  eq,
  inArray,
  lt,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  printOrderFiles,
  printOrderNumbers,
  printOrders,
} from './print-orders.schema.js';

type Order = typeof printOrders.$inferSelect;
type NewOrder = Pick<
  Order,
  'id' | 'browserId' | 'customerName' | 'phone' | 'note'
>;
type NewFile = Omit<
  typeof printOrderFiles.$inferInsert,
  'tenantId' | 'orderId' | 'position' | 'uploaded'
>;

const ofOrder = (tenantId: string, id: string) =>
  and(eq(printOrders.tenantId, tenantId), eq(printOrders.id, id));

const ofFile = (tenantId: string, orderId: string, id: string) =>
  and(
    eq(printOrderFiles.tenantId, tenantId),
    eq(printOrderFiles.orderId, orderId),
    eq(printOrderFiles.id, id),
  );

@Injectable()
export class PrintOrdersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(
    tenantId: string,
    id: string,
    db: Database | Transaction = this.db,
  ) {
    const [order] = await db
      .select()
      .from(printOrders)
      .where(ofOrder(tenantId, id));
    return order;
  }

  /** Lets no one else change or delete it until the transaction ends. */
  async lock(tx: Transaction, tenantId: string, id: string) {
    const [order] = await tx
      .select()
      .from(printOrders)
      .where(ofOrder(tenantId, id))
      .for('update');
    return order;
  }

  /** The oldest first. Without those that are not sent yet. */
  listSent(tenantId: string) {
    return this.db
      .select({
        order: printOrders,
        fileCount: this.db.$count(
          printOrderFiles,
          eq(printOrderFiles.orderId, printOrders.id),
        ),
      })
      .from(printOrders)
      .where(
        and(
          eq(printOrders.tenantId, tenantId),
          ne(printOrders.status, 'uploading'),
        ),
      )
      .orderBy(asc(printOrders.sentAt));
  }

  listFiles(
    tenantId: string,
    orderId: string,
    db: Database | Transaction = this.db,
  ) {
    return db
      .select()
      .from(printOrderFiles)
      .where(
        and(
          eq(printOrderFiles.tenantId, tenantId),
          eq(printOrderFiles.orderId, orderId),
        ),
      )
      .orderBy(asc(printOrderFiles.position));
  }

  /** With the status of its order. */
  async findFile(tenantId: string, orderId: string, id: string) {
    const [file] = await this.db
      .select({
        name: printOrderFiles.name,
        size: printOrderFiles.size,
        status: printOrders.status,
      })
      .from(printOrderFiles)
      .innerJoin(printOrders, eq(printOrders.id, printOrderFiles.orderId))
      .where(ofFile(tenantId, orderId, id));
    return file;
  }

  countWaitingOfBrowser(tx: Transaction, tenantId: string, browserId: string) {
    return this.count(
      tx,
      and(
        eq(printOrders.tenantId, tenantId),
        eq(printOrders.browserId, browserId),
        eq(printOrders.status, 'waiting'),
      ),
    );
  }

  /** Also those that are being uploaded. */
  countWaitingOfShop(tx: Transaction, tenantId: string) {
    return this.count(
      tx,
      and(
        eq(printOrders.tenantId, tenantId),
        inArray(printOrders.status, ['uploading', 'waiting']),
      ),
    );
  }

  /** `false`: the ID already exists. */
  async insert(
    tx: Transaction,
    tenantId: string,
    order: NewOrder,
    files: NewFile[],
  ) {
    const inserted = await tx
      .insert(printOrders)
      .values({ ...order, tenantId, status: 'uploading' })
      .onConflictDoNothing()
      .returning({ id: printOrders.id });
    if (inserted.length === 0) {
      return false;
    }
    await tx.insert(printOrderFiles).values(
      files.map((file, position) => ({
        ...file,
        position,
        orderId: order.id,
        tenantId,
      })),
    );
    return true;
  }

  /** `false`: the order was deleted in the meantime. */
  async markUploaded(tenantId: string, orderId: string, id: string) {
    const updated = await this.db
      .update(printOrderFiles)
      .set({ uploaded: true })
      .where(ofFile(tenantId, orderId, id))
      .returning({ id: printOrderFiles.id });
    return updated.length > 0;
  }

  async nextDailyNumber(tx: Transaction, tenantId: string, day: string) {
    const [row] = await tx
      .insert(printOrderNumbers)
      .values({ tenantId, day, last: 1 })
      .onConflictDoUpdate({
        target: printOrderNumbers.tenantId,
        set: {
          day,
          last: sql`case when ${printOrderNumbers.day} = excluded.day
            then ${printOrderNumbers.last} + 1 else 1 end`,
        },
      })
      .returning({ last: printOrderNumbers.last });
    return row!.last;
  }

  async update(
    tx: Transaction,
    tenantId: string,
    id: string,
    changes: Partial<
      Pick<Order, 'status' | 'takenBy' | 'dailyNumber' | 'day' | 'sentAt'>
    >,
  ) {
    const [order] = await tx
      .update(printOrders)
      .set(changes)
      .where(ofOrder(tenantId, id))
      .returning();
    return order!;
  }

  /** Also deletes the rows of its files. */
  async delete(tx: Transaction, tenantId: string, id: string) {
    await tx.delete(printOrders).where(ofOrder(tenantId, id));
  }

  /**
   * Orders sent before this day, and uploads that began before this time. Of
   * every Tenant, because no user asks for this.
   */
  listOld(today: string, uploadsBefore: Date) {
    return this.db
      .select({ id: printOrders.id, tenantId: printOrders.tenantId })
      .from(printOrders)
      .where(
        or(
          lt(printOrders.day, today),
          and(
            eq(printOrders.status, 'uploading'),
            lt(printOrders.createdAt, uploadsBefore),
          ),
        ),
      );
  }

  private async count(tx: Transaction, where: SQL | undefined) {
    const [row] = await tx
      .select({ count: count() })
      .from(printOrders)
      .where(where);
    return row!.count;
  }
}

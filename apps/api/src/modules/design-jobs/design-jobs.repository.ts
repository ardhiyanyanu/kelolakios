import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  type SQL,
} from 'drizzle-orm';
import { sumOf } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  designJobPayments,
  designJobPaymentVoids,
  designJobRefunds,
  designJobs,
  designJobSettings,
} from './design-jobs.schema.js';

type NewJob = Omit<typeof designJobs.$inferInsert, 'tenantId' | 'createdAt'>;
type New<T extends { $inferInsert: object }> = Omit<
  T['$inferInsert'],
  'tenantId' | 'createdAt'
>;
interface Range {
  from: string;
  to: string;
}

@Injectable()
export class DesignJobsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findDownPaymentPercent(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ) {
    const [settings] = await tx
      .select({ percent: designJobSettings.downPaymentPercent })
      .from(designJobSettings)
      .where(eq(designJobSettings.tenantId, tenantId));
    return settings?.percent;
  }

  async saveDownPaymentPercent(tenantId: string, downPaymentPercent: number) {
    await this.db
      .insert(designJobSettings)
      .values({ tenantId, downPaymentPercent })
      .onConflictDoUpdate({
        target: designJobSettings.tenantId,
        set: { downPaymentPercent },
      });
  }

  /** Earliest due date first. */
  listUnfinished(tenantId: string) {
    return this.find(
      this.db,
      tenantId,
      isNull(designJobs.finishedAt),
      [asc(designJobs.dueDate), asc(designJobs.createdAt)],
    );
  }

  /** Last finished first. */
  listFinished(tenantId: string, before: Date | undefined, limit: number) {
    return this.find(
      this.db,
      tenantId,
      and(
        isNotNull(designJobs.finishedAt),
        before && lt(designJobs.finishedAt, before),
      ),
      [desc(designJobs.finishedAt)],
      limit,
    );
  }

  /** Lets no one else change the job until the transaction ends. */
  async lock(tx: Transaction, tenantId: string, id: string) {
    await tx
      .select({ id: designJobs.id })
      .from(designJobs)
      .where(and(eq(designJobs.tenantId, tenantId), eq(designJobs.id, id)))
      .for('update');
    return this.findById(tx, tenantId, id);
  }

  async findById(tx: Transaction, tenantId: string, id: string) {
    const [job] = await this.find(tx, tenantId, eq(designJobs.id, id), []);
    return job;
  }

  async insert(tx: Transaction, tenantId: string, job: NewJob) {
    await tx
      .insert(designJobs)
      .values({ ...job, tenantId })
      .onConflictDoNothing();
  }

  async update(
    tx: Transaction,
    tenantId: string,
    id: string,
    changes: Partial<Omit<NewJob, 'id'>>,
  ) {
    await tx
      .update(designJobs)
      .set(changes)
      .where(and(eq(designJobs.tenantId, tenantId), eq(designJobs.id, id)));
  }

  /** `false`: the ID already exists. */
  insertPayment(
    tx: Transaction,
    tenantId: string,
    payment: New<typeof designJobPayments>,
  ) {
    return inserted(
      tx
        .insert(designJobPayments)
        .values({ ...payment, tenantId })
        .onConflictDoNothing()
        .returning({ id: designJobPayments.id }),
    );
  }

  insertPaymentVoid(
    tx: Transaction,
    tenantId: string,
    paymentVoid: New<typeof designJobPaymentVoids>,
  ) {
    return inserted(
      tx
        .insert(designJobPaymentVoids)
        .values({ ...paymentVoid, tenantId })
        .onConflictDoNothing()
        .returning({ id: designJobPaymentVoids.id }),
    );
  }

  insertRefund(
    tx: Transaction,
    tenantId: string,
    refund: New<typeof designJobRefunds>,
  ) {
    return inserted(
      tx
        .insert(designJobRefunds)
        .values({ ...refund, tenantId })
        .onConflictDoNothing()
        .returning({ id: designJobRefunds.id }),
    );
  }

  paymentsByDay(tenantId: string, range: Range) {
    const { day } = designJobPayments;
    return this.db
      .select({ day, amount: sumOf(designJobPayments.amount) })
      .from(designJobPayments)
      .where(
        and(
          eq(designJobPayments.tenantId, tenantId),
          gte(day, range.from),
          lte(day, range.to),
        ),
      )
      .groupBy(day);
  }

  paymentVoidsByDay(tenantId: string, range: Range) {
    const { day } = designJobPaymentVoids;
    return this.db
      .select({ day, amount: sumOf(designJobPayments.amount) })
      .from(designJobPaymentVoids)
      .innerJoin(
        designJobPayments,
        eq(designJobPayments.id, designJobPaymentVoids.paymentId),
      )
      .where(
        and(
          eq(designJobPaymentVoids.tenantId, tenantId),
          gte(day, range.from),
          lte(day, range.to),
        ),
      )
      .groupBy(day);
  }

  refundsByDay(tenantId: string, range: Range) {
    const { day } = designJobRefunds;
    return this.db
      .select({ day, amount: sumOf(designJobRefunds.amount) })
      .from(designJobRefunds)
      .where(
        and(
          eq(designJobRefunds.tenantId, tenantId),
          gte(day, range.from),
          lte(day, range.to),
        ),
      )
      .groupBy(day);
  }

  private async find(
    db: Database | Transaction,
    tenantId: string,
    where: SQL | undefined,
    order: SQL[],
    limit = 1_000,
  ) {
    const rows = await db
      .select({
        job: designJobs,
        refund: designJobRefunds.amount,
        refundedBy: designJobRefunds.enteredBy,
      })
      .from(designJobs)
      .leftJoin(designJobRefunds, eq(designJobRefunds.jobId, designJobs.id))
      .where(and(eq(designJobs.tenantId, tenantId), where))
      .orderBy(...order)
      .limit(limit);
    if (rows.length === 0) {
      return [];
    }

    const payments = await db
      .select({ payment: designJobPayments, void: designJobPaymentVoids })
      .from(designJobPayments)
      .leftJoin(
        designJobPaymentVoids,
        eq(designJobPaymentVoids.paymentId, designJobPayments.id),
      )
      .where(
        and(
          eq(designJobPayments.tenantId, tenantId),
          inArray(
            designJobPayments.jobId,
            rows.map((row) => row.job.id),
          ),
        ),
      )
      .orderBy(asc(designJobPayments.createdAt));
    const paymentsByJob = Map.groupBy(payments, (p) => p.payment.jobId);

    return rows.map((row) => ({
      ...row.job,
      refund: row.refund ?? 0,
      refundedBy: row.refundedBy,
      payments: (paymentsByJob.get(row.job.id) ?? []).map((p) => ({
        ...p.payment,
        void: p.void,
      })),
    }));
  }
}

async function inserted(rows: PromiseLike<unknown[]>): Promise<boolean> {
  return (await rows).length > 0;
}

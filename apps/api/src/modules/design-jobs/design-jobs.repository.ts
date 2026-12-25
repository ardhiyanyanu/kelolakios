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
  sql,
} from 'drizzle-orm';
import { intervalIn, sumOf } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import { isUnknownReference } from '../../db/foreign-key.js';
import type { Transaction } from '../../db/transaction.js';
import {
  designJobClicks,
  designJobClickVoids,
  designJobPayments,
  designJobPaymentVoids,
  designJobRefunds,
  designJobs,
  designJobSettings,
  JOB_MACHINE_KEY,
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

  /** `no-machine`: this Tenant has no such machine or counter. */
  async insertClicks(
    tx: Transaction,
    tenantId: string,
    clicks: New<typeof designJobClicks>,
  ): Promise<'saved' | 'id-exists' | 'no-machine'> {
    try {
      const isNew = await inserted(
        tx
          .insert(designJobClicks)
          .values({ ...clicks, tenantId })
          .onConflictDoNothing()
          .returning({ id: designJobClicks.id }),
      );
      return isNew ? 'saved' : 'id-exists';
    } catch (error) {
      if (isUnknownReference(error, JOB_MACHINE_KEY)) return 'no-machine';
      throw error;
    }
  }

  insertClicksVoid(
    tx: Transaction,
    tenantId: string,
    clicksVoid: New<typeof designJobClickVoids>,
  ) {
    return inserted(
      tx
        .insert(designJobClickVoids)
        .values({ ...clicksVoid, tenantId })
        .onConflictDoNothing()
        .returning({ id: designJobClickVoids.id }),
    );
  }

  /** By the interval between these times. Without what was voided. */
  clicksBetween(tenantId: string, machineId: string, times: Date[]) {
    return this.db
      .select({
        interval: intervalIn(designJobClicks.createdAt, times),
        counter: designJobClicks.counter,
        clicks: sumOf(designJobClicks.clicks),
      })
      .from(designJobClicks)
      .leftJoin(
        designJobClickVoids,
        eq(designJobClickVoids.clicksId, designJobClicks.id),
      )
      .where(
        and(
          eq(designJobClicks.tenantId, tenantId),
          eq(designJobClicks.machineId, machineId),
          gte(designJobClicks.createdAt, times[0]!),
          isNull(designJobClickVoids.id),
        ),
      )
      .groupBy(sql`1`, designJobClicks.counter);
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

    const ids = rows.map((row) => row.job.id);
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
          inArray(designJobPayments.jobId, ids),
        ),
      )
      .orderBy(asc(designJobPayments.createdAt));
    const paymentsByJob = Map.groupBy(payments, (p) => p.payment.jobId);

    const clicks = await db
      .select({ clicks: designJobClicks, void: designJobClickVoids })
      .from(designJobClicks)
      .leftJoin(
        designJobClickVoids,
        eq(designJobClickVoids.clicksId, designJobClicks.id),
      )
      .where(
        and(
          eq(designJobClicks.tenantId, tenantId),
          inArray(designJobClicks.jobId, ids),
        ),
      )
      .orderBy(asc(designJobClicks.createdAt));
    const clicksByJob = Map.groupBy(clicks, (c) => c.clicks.jobId);

    return rows.map((row) => ({
      ...row.job,
      refund: row.refund ?? 0,
      refundedBy: row.refundedBy,
      payments: (paymentsByJob.get(row.job.id) ?? []).map((p) => ({
        ...p.payment,
        void: p.void,
      })),
      clicks: (clicksByJob.get(row.job.id) ?? []).map((c) => ({
        ...c.clicks,
        void: c.void,
      })),
    }));
  }
}

async function inserted(rows: PromiseLike<unknown[]>): Promise<boolean> {
  return (await rows).length > 0;
}

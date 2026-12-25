import {
  calculateJobMoney,
  type CancelDesignJob,
  type CreateDesignJob,
  type CreateJobClicks,
  type CreateJobPayment,
  type DayRange,
  type DesignJob,
  type DesignJobSettings,
  type FinishedJobPage,
  isFinished,
  type MoveDesignJob,
  type SaveDesignJob,
  shopToday,
  type VoidInput,
  whyNotMove,
} from '@kelolakios/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { CashSessionService } from '../cash-session/cash-session.service.js';
import { DesignJobsRepository } from './design-jobs.repository.js';

type StoredJob = NonNullable<
  Awaited<ReturnType<DesignJobsRepository['findById']>>
>;

const PAGE_SIZE = 30;
const DEFAULT_DOWN_PAYMENT_PERCENT = 50;

const REFUSALS = {
  finished: 'Pesanan ini sudah selesai atau dibatalkan.',
  'needs-down-payment': 'Uang muka belum cukup.',
  'needs-full-payment': 'Pesanan ini belum lunas.',
};

@Injectable()
export class DesignJobsService {
  constructor(
    private readonly repository: DesignJobsRepository,
    private readonly cashSession: CashSessionService,
    private readonly transactions: TransactionRunner,
  ) {}

  async getSettings(tenantId: string): Promise<DesignJobSettings> {
    const percent = await this.repository.findDownPaymentPercent(tenantId);
    return { downPaymentPercent: percent ?? DEFAULT_DOWN_PAYMENT_PERCENT };
  }

  async saveSettings(tenantId: string, input: DesignJobSettings) {
    await this.repository.saveDownPaymentPercent(
      tenantId,
      input.downPaymentPercent,
    );
    return input;
  }

  async listUnfinished(tenantId: string): Promise<DesignJob[]> {
    return (await this.repository.listUnfinished(tenantId)).map(toJob);
  }

  async listFinished(
    tenantId: string,
    before?: string,
  ): Promise<FinishedJobPage> {
    const rows = await this.repository.listFinished(
      tenantId,
      before === undefined ? undefined : new Date(before),
      PAGE_SIZE + 1,
    );
    return {
      jobs: rows.slice(0, PAGE_SIZE).map(toJob),
      hasMore: rows.length > PAGE_SIZE,
    };
  }

  create(tenantId: string, input: CreateDesignJob): Promise<DesignJob> {
    return this.transactions.run(async (tx) => {
      const percent = await this.repository.findDownPaymentPercent(
        tenantId,
        tx,
      );
      await this.repository.insert(tx, tenantId, {
        ...input,
        status: 'ordered',
        downPaymentPercent: percent ?? DEFAULT_DOWN_PAYMENT_PERCENT,
      });
      // Also finds the job when this request was sent before.
      const job = await this.repository.findById(tx, tenantId, input.id);
      if (!job) {
        throw new ConflictException('ID sudah dipakai.');
      }
      return toJob(job);
    });
  }

  update(
    tenantId: string,
    id: string,
    input: SaveDesignJob,
  ): Promise<DesignJob> {
    return this.change(tenantId, id, async (tx, job) => {
      if (isFinished(job.status)) {
        throw new ConflictException(REFUSALS.finished);
      }
      if (input.price < calculateJobMoney(job).paid) {
        throw new ConflictException(
          'Harga tidak boleh lebih rendah dari yang sudah dibayar.',
        );
      }
      await this.repository.update(tx, tenantId, id, input);
    });
  }

  move(
    tenantId: string,
    id: string,
    { status }: MoveDesignJob,
  ): Promise<DesignJob> {
    return this.change(tenantId, id, async (tx, job) => {
      if (job.status === status) {
        return;
      }
      const refusal = whyNotMove(job, status);
      if (refusal) {
        throw new ConflictException(REFUSALS[refusal]);
      }
      await this.repository.update(tx, tenantId, id, {
        status,
        finishedAt: isFinished(status) ? new Date() : null,
      });
    });
  }

  pay(
    tenantId: string,
    id: string,
    input: CreateJobPayment,
    enteredBy: string,
  ): Promise<DesignJob> {
    return this.changeCash(tenantId, id, async (tx, job, openSession) => {
      const before = job.payments.find((payment) => payment.id === input.id);
      if (before) {
        if (before.amount !== input.amount) {
          throw new ConflictException(
            'Pembayaran ini sudah tersimpan dengan jumlah yang berbeda.',
          );
        }
        return;
      }
      if (isFinished(job.status)) {
        throw new ConflictException(REFUSALS.finished);
      }
      if (input.amount > calculateJobMoney(job).remaining) {
        throw new BadRequestException('Pembayaran melebihi sisa tagihan.');
      }
      const cashSessionId = openSession();
      await this.saved(
        this.repository.insertPayment(tx, tenantId, {
          ...input,
          jobId: id,
          cashSessionId,
          enteredBy,
          day: shopToday(),
        }),
      );
      await this.cashSession.addEntry(tx, tenantId, {
        id: input.id,
        cashSessionId,
        kind: 'job-payment',
        amount: input.amount,
        note: job.customerName,
        enteredBy,
      });
    });
  }

  /** A Completed job is no longer paid in full, so it goes back one step. */
  voidPayment(
    tenantId: string,
    id: string,
    paymentId: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<DesignJob> {
    return this.changeCash(tenantId, id, async (tx, job, openSession) => {
      const payment = job.payments.find((p) => p.id === paymentId);
      if (!payment) {
        throw new NotFoundException('Pembayaran tidak ditemukan.');
      }
      if (payment.void) {
        if (payment.void.id === input.id) {
          return;
        }
        throw new ConflictException('Pembayaran ini sudah dibatalkan.');
      }
      if (job.status === 'cancelled') {
        throw new ConflictException('Pesanan ini sudah dibatalkan.');
      }
      const cashSessionId = openSession();
      await this.saved(
        this.repository.insertPaymentVoid(tx, tenantId, {
          ...input,
          paymentId,
          cashSessionId,
          enteredBy,
          day: shopToday(),
        }),
      );
      await this.cashSession.addEntry(tx, tenantId, {
        id: input.id,
        cashSessionId,
        kind: 'job-payment-void',
        amount: -payment.amount,
        note: input.reason,
        enteredBy,
      });
      if (job.status === 'completed') {
        await this.repository.update(tx, tenantId, id, {
          status: 'ready-for-pickup',
          finishedAt: null,
        });
      }
    });
  }

  /** The Down Payment is kept. What was paid above it is given back. */
  cancel(
    tenantId: string,
    id: string,
    input: CancelDesignJob,
    enteredBy: string,
  ): Promise<DesignJob> {
    return this.changeCash(tenantId, id, async (tx, job, openSession) => {
      if (job.cancellationId === input.id) {
        return;
      }
      if (isFinished(job.status)) {
        throw new ConflictException(REFUSALS.finished);
      }
      const { refundIfCancelled } = calculateJobMoney(job);
      if (refundIfCancelled !== input.refund) {
        throw new ConflictException(
          'Pembayaran pesanan ini sudah berubah. Periksa lagi uang yang dikembalikan.',
        );
      }
      if (refundIfCancelled > 0) {
        const cashSessionId = openSession();
        await this.saved(
          this.repository.insertRefund(tx, tenantId, {
            id: input.id,
            jobId: id,
            cashSessionId,
            enteredBy,
            day: shopToday(),
            amount: refundIfCancelled,
          }),
        );
        await this.cashSession.addEntry(tx, tenantId, {
          id: input.id,
          cashSessionId,
          kind: 'job-refund',
          amount: -refundIfCancelled,
          note: job.customerName,
          enteredBy,
        });
      }
      await this.repository.update(tx, tenantId, id, {
        status: 'cancelled',
        finishedAt: new Date(),
        cancellationId: input.id,
      });
    });
  }

  /** Allowed in every status: the clicks are often known only afterwards. */
  addClicks(
    tenantId: string,
    id: string,
    input: CreateJobClicks,
    enteredBy: string,
  ): Promise<DesignJob> {
    return this.change(tenantId, id, async (tx, job) => {
      const before = job.clicks.find((clicks) => clicks.id === input.id);
      if (before) {
        if (
          before.clicks !== input.clicks ||
          before.machineId !== input.machineId ||
          before.counter !== input.counter
        ) {
          throw new ConflictException(
            'Klik ini sudah tersimpan dengan isi yang berbeda.',
          );
        }
        return;
      }
      const answer = await this.repository.insertClicks(tx, tenantId, {
        ...input,
        jobId: id,
        enteredBy,
      });
      if (answer === 'no-machine') {
        throw new NotFoundException('Mesin atau penghitungnya tidak ditemukan.');
      }
      if (answer === 'id-exists') {
        throw new ConflictException('ID sudah dipakai.');
      }
    });
  }

  voidClicks(
    tenantId: string,
    id: string,
    clicksId: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<DesignJob> {
    return this.change(tenantId, id, async (tx, job) => {
      const clicks = job.clicks.find((c) => c.id === clicksId);
      if (!clicks) {
        throw new NotFoundException('Klik tidak ditemukan.');
      }
      if (clicks.void) {
        if (clicks.void.id === input.id) return;
        throw new ConflictException('Klik ini sudah dibatalkan.');
      }
      await this.saved(
        this.repository.insertClicksVoid(tx, tenantId, {
          ...input,
          clicksId,
          enteredBy,
        }),
      );
    });
  }

  /**
   * Clicks that jobs took on a machine, by the interval between these times. 1
   * is from the first time to the second.
   */
  async clicksBetween(tenantId: string, machineId: string, times: Date[]) {
    return times.length < 2
      ? []
      : this.repository.clicksBetween(tenantId, machineId, times);
  }

  paymentsByDay(tenantId: string, range: DayRange) {
    return this.repository.paymentsByDay(tenantId, range);
  }

  /** Voided Payments and refunds, by the day the money went back. */
  async returnsByDay(tenantId: string, range: DayRange) {
    return [
      ...(await this.repository.paymentVoidsByDay(tenantId, range)),
      ...(await this.repository.refundsByDay(tenantId, range)),
    ];
  }

  private change(
    tenantId: string,
    id: string,
    work: (tx: Transaction, job: StoredJob) => Promise<void>,
  ): Promise<DesignJob> {
    return this.transactions.run((tx) => this.changeIn(tx, tenantId, id, work));
  }

  /**
   * Like `change`, for work that may move cash. The session is locked before
   * the job, as everywhere, so that two requests never wait for each other.
   */
  private changeCash(
    tenantId: string,
    id: string,
    work: (
      tx: Transaction,
      job: StoredJob,
      /** The ID of the open session. Refused when there is none. */
      openSession: () => string,
    ) => Promise<void>,
  ): Promise<DesignJob> {
    return this.transactions.run(async (tx) => {
      const sessionId = await this.cashSession.lockOpenIfAny(tx, tenantId);
      return this.changeIn(tx, tenantId, id, (_, job) =>
        work(tx, job, () => {
          if (sessionId === undefined) {
            throw new ConflictException(
              'Sesi kas belum dibuka. Mulai kasir dulu.',
            );
          }
          return sessionId;
        }),
      );
    });
  }

  private async changeIn(
    tx: Transaction,
    tenantId: string,
    id: string,
    work: (tx: Transaction, job: StoredJob) => Promise<void>,
  ): Promise<DesignJob> {
    const job = await this.repository.lock(tx, tenantId, id);
    if (!job) {
      throw new NotFoundException('Pesanan tidak ditemukan.');
    }
    await work(tx, job);
    return toJob((await this.repository.findById(tx, tenantId, id))!);
  }

  private async saved(inserting: Promise<boolean>) {
    if (!(await inserting)) {
      throw new ConflictException('ID sudah dipakai.');
    }
  }
}

function toJob(stored: StoredJob): DesignJob {
  return {
    id: stored.id,
    customerName: stored.customerName,
    phone: stored.phone,
    description: stored.description,
    price: stored.price,
    dueDate: stored.dueDate,
    fileLink: stored.fileLink,
    status: stored.status,
    downPaymentPercent: stored.downPaymentPercent,
    createdAt: stored.createdAt.toISOString(),
    payments: stored.payments.map((payment) => ({
      id: payment.id,
      amount: payment.amount,
      enteredBy: payment.enteredBy,
      createdAt: payment.createdAt.toISOString(),
      void: payment.void && {
        reason: payment.void.reason,
        enteredBy: payment.void.enteredBy,
        createdAt: payment.void.createdAt.toISOString(),
      },
    })),
    clicks: stored.clicks.map((clicks) => ({
      id: clicks.id,
      machineId: clicks.machineId,
      counter: clicks.counter,
      clicks: clicks.clicks,
      enteredBy: clicks.enteredBy,
      createdAt: clicks.createdAt.toISOString(),
      void: clicks.void && {
        reason: clicks.void.reason,
        enteredBy: clicks.void.enteredBy,
        createdAt: clicks.void.createdAt.toISOString(),
      },
    })),
    refund: stored.refund,
    refundedBy: stored.refundedBy,
    finishedAt: stored.finishedAt?.toISOString() ?? null,
  };
}

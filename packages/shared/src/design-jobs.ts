import { z } from 'zod';
import {
  idSchema,
  nameSchema,
  positiveRupiahSchema,
  type VoidInfo,
} from './common.js';
import { type Counter, counterSchema } from './machines.js';
import { daySchema } from './time.js';

/** In the order of the work. */
export const ACTIVE_JOB_STATUSES = [
  'ordered',
  'designing',
  'waiting-for-approval',
  'production',
  'ready-for-pickup',
] as const;

export const jobStatusSchema = z.enum([...ACTIVE_JOB_STATUSES, 'completed']);
export type JobStatus = z.infer<typeof jobStatusSchema> | 'cancelled';

export const saveDesignJobSchema = z.object({
  customerName: nameSchema,
  phone: z
    .string()
    .trim()
    .min(1, 'Nomor telepon harus diisi.')
    .max(30, 'Nomor telepon terlalu panjang.'),
  /** What is made, such as "Banner 2 x 1 m". */
  description: z.string().trim().max(500, 'Keterangan terlalu panjang.'),
  price: positiveRupiahSchema,
  dueDate: daySchema,
  /** Only web addresses, because the app shows it as a link. */
  fileLink: z
    .union([
      z.literal(''),
      z.url({
        protocol: /^https?$/,
        error: 'Tautan harus diawali http:// atau https://.',
      }),
    ])
    .refine((link) => link.length <= 1_000, {
      message: 'Tautan terlalu panjang.',
    }),
});
export type SaveDesignJob = z.infer<typeof saveDesignJobSchema>;

export const createDesignJobSchema = z.object({
  id: idSchema,
  ...saveDesignJobSchema.shape,
});
export type CreateDesignJob = z.infer<typeof createDesignJobSchema>;

export const moveDesignJobSchema = z.object({ status: jobStatusSchema });
export type MoveDesignJob = z.infer<typeof moveDesignJobSchema>;

export const createJobPaymentSchema = z.object({
  id: idSchema,
  amount: positiveRupiahSchema,
});
export type CreateJobPayment = z.infer<typeof createJobPaymentSchema>;

/** Clicks that the job took on a machine. Only to explain them: optional. */
export const createJobClicksSchema = z.object({
  id: idSchema,
  machineId: z.uuid('Mesin harus dipilih.'),
  counter: counterSchema,
  clicks: z
    .number('Jumlah klik harus diisi.')
    .int('Jumlah klik harus bilangan bulat.')
    .min(1, 'Jumlah klik minimal 1.')
    .max(1_000_000, 'Jumlah klik terlalu besar.'),
});
export type CreateJobClicks = z.infer<typeof createJobClicksSchema>;

export const cancelDesignJobSchema = z.object({
  id: idSchema,
  /** What the user was told to give back. Refused when it has changed. */
  refund: z.number().int().min(0),
});
export type CancelDesignJob = z.infer<typeof cancelDesignJobSchema>;

export const designJobSettingsSchema = z.object({
  /** Of new jobs. A job keeps the percentage it was made with. */
  downPaymentPercent: z
    .number('Persentase harus diisi.')
    .int('Persentase harus bilangan bulat.')
    .min(0, 'Persentase tidak boleh negatif.')
    .max(100, 'Persentase paling besar 100.'),
});
export type DesignJobSettings = z.infer<typeof designJobSettingsSchema>;

export interface JobPayment {
  id: string;
  amount: number;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
  void: VoidInfo | null;
}

export interface JobClicks {
  id: string;
  machineId: string;
  counter: Counter;
  clicks: number;
  enteredBy: string | null;
  createdAt: string;
  void: VoidInfo | null;
}

export interface DesignJob extends CreateDesignJob {
  status: JobStatus;
  downPaymentPercent: number;
  createdAt: string;
  /** Oldest first, with those that were voided. */
  payments: JobPayment[];
  /** Oldest first, with those that were voided. */
  clicks: JobClicks[];
  /** Given back when the job was cancelled. */
  refund: number;
  /** Who gave it back. `null` when nothing was, or it was not recorded. */
  refundedBy: string | null;
  /** When it was Completed or Cancelled. */
  finishedAt: string | null;
}

/** Response of GET /design-jobs/finished, newest first. */
export interface FinishedJobPage {
  jobs: DesignJob[];
  hasMore: boolean;
}

export interface JobMoney {
  paid: number;
  remaining: number;
  /** What must be paid before the job leaves Ordered. */
  downPayment: number;
  /** What the customer gets back if the job is cancelled now. */
  refundIfCancelled: number;
}

export function calculateJobMoney(
  job: Pick<DesignJob, 'price' | 'downPaymentPercent'> & {
    payments: { amount: number; void: unknown }[];
  },
): JobMoney {
  const paid = job.payments.reduce(
    (sum, payment) => sum + (payment.void ? 0 : payment.amount),
    0,
  );
  const downPayment = Math.ceil((job.price * job.downPaymentPercent) / 100);
  return {
    paid,
    remaining: job.price - paid,
    downPayment,
    refundIfCancelled: Math.max(paid - downPayment, 0),
  };
}

export const isFinished = (status: JobStatus) =>
  status === 'completed' || status === 'cancelled';

/** Why the job cannot move to this status, or `undefined` when it can. */
export function whyNotMove(
  job: Parameters<typeof calculateJobMoney>[0] & { status: JobStatus },
  to: JobStatus,
): 'finished' | 'needs-down-payment' | 'needs-full-payment' | undefined {
  const { paid, remaining, downPayment } = calculateJobMoney(job);
  if (isFinished(job.status)) return 'finished';
  if (to === 'completed' && remaining > 0) return 'needs-full-payment';
  if (job.status === 'ordered' && to !== 'ordered' && paid < downPayment) {
    return 'needs-down-payment';
  }
  return undefined;
}

import type { Counter, JobStatus } from '@kelolakios/shared';
import {
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, rupiah } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';
import { cashSessions } from '../cash-session/cash-session.schema.js';
import { ofMachineCounter } from '../machines/machines.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

const cashSessionId = () =>
  uuid('cash_session_id')
    .notNull()
    .references(() => cashSessions.id);

/** No row: the Tenant uses the default. */
export const designJobSettings = pgTable('design_job_settings', {
  tenantId: tenantId().primaryKey(),
  downPaymentPercent: integer('down_payment_percent').notNull(),
});

export const designJobs = pgTable(
  'design_jobs',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    customerName: text('customer_name').notNull(),
    phone: text().notNull(),
    description: text().notNull(),
    price: rupiah('price').notNull(),
    dueDate: date('due_date', { mode: 'string' }).notNull(),
    fileLink: text('file_link').notNull(),
    status: text().$type<JobStatus>().notNull(),
    /** As it was when the job was made. */
    downPaymentPercent: integer('down_payment_percent').notNull(),
    createdAt: createdAt(),
    /** When it was Completed or Cancelled. */
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    /** The ID of the request that cancelled it. */
    cancellationId: uuid('cancellation_id'),
  },
  (table) => [
    index('design_jobs_tenant_finished_idx').on(
      table.tenantId,
      table.finishedAt,
    ),
  ],
);

/** Append-only. A wrong Payment gets a row in `design_job_payment_voids`. */
export const designJobPayments = pgTable(
  'design_job_payments',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => designJobs.id),
    cashSessionId: cashSessionId(),
    day: date({ mode: 'string' }).notNull(),
    amount: rupiah('amount').notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    index('design_job_payments_job_id_idx').on(table.jobId),
    index('design_job_payments_tenant_day_idx').on(table.tenantId, table.day),
  ],
);

export const designJobPaymentVoids = pgTable(
  'design_job_payment_voids',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** Unique: a Payment is voided once. */
    paymentId: uuid('payment_id')
      .notNull()
      .unique()
      .references(() => designJobPayments.id),
    cashSessionId: cashSessionId(),
    day: date({ mode: 'string' }).notNull(),
    reason: text().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    index('design_job_payment_voids_tenant_day_idx').on(
      table.tenantId,
      table.day,
    ),
  ],
);

/** What a customer got back when the job was cancelled. */
export const designJobRefunds = pgTable(
  'design_job_refunds',
  {
    /** The same ID as the cancellation. */
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    jobId: uuid('job_id')
      .notNull()
      .unique()
      .references(() => designJobs.id),
    cashSessionId: cashSessionId(),
    day: date({ mode: 'string' }).notNull(),
    amount: rupiah('amount').notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    index('design_job_refunds_tenant_day_idx').on(table.tenantId, table.day),
  ],
);

export const JOB_MACHINE_KEY = 'design_job_clicks_machine_fkey';

/**
 * Clicks that a job took on a machine. Append-only: a wrong entry gets a row in
 * `design_job_click_voids`.
 */
export const designJobClicks = pgTable(
  'design_job_clicks',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => designJobs.id),
    machineId: uuid('machine_id').notNull(),
    counter: text().$type<Counter>().notNull(),
    clicks: integer().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    ofMachineCounter(
      JOB_MACHINE_KEY,
      table.tenantId,
      table.machineId,
      table.counter,
    ),
    index('design_job_clicks_job_id_idx').on(table.jobId),
    index('design_job_clicks_machine_idx').on(table.machineId, table.createdAt),
  ],
);

export const designJobClickVoids = pgTable(
  'design_job_click_voids',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** Unique: an entry is voided once. */
    clicksId: uuid('clicks_id')
      .notNull()
      .unique()
      .references(() => designJobClicks.id),
    reason: text().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [enteredByUser(table.tenantId, table.enteredBy)],
);

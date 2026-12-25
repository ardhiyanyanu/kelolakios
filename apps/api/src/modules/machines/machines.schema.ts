import type { Counter, Counting } from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt } from '../../db/columns.js';
import { enteredBy, enteredByUser, tenants } from '../auth/auth.schema.js';
import { materials } from '../stock/stock.schema.js';

const tenantId = () =>
  uuid('tenant_id')
    .notNull()
    .references(() => tenants.id);

/** Never deleted: Sales and readings refer to it. */
export const machines = pgTable(
  'machines',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    name: text().notNull(),
    counting: text().$type<Counting>().notNull(),
    /** The usual Material, from which waste is taken. */
    materialId: uuid('material_id')
      .notNull()
      .references(() => materials.id),
    retired: boolean().notNull(),
    createdAt: createdAt(),
  },
  (table) => [unique('machines_tenant_id_key').on(table.tenantId, table.id)],
);

/** So that a reference can name only a counter that the machine has. */
export const machineCounters = pgTable(
  'machine_counters',
  {
    tenantId: tenantId(),
    machineId: uuid('machine_id').notNull(),
    counter: text().$type<Counter>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.tenantId, table.machineId, table.counter] }),
    foreignKey({
      name: 'machine_counters_machine_fkey',
      columns: [table.tenantId, table.machineId],
      foreignColumns: [machines.tenantId, machines.id],
    }),
  ],
);

/** For other modules that refer to a machine: it must be of the same Tenant. */
export const ofMachine = (
  name: string,
  tenantId: AnyPgColumn,
  machineId: AnyPgColumn,
) =>
  foreignKey({
    name,
    columns: [tenantId, machineId],
    foreignColumns: [machines.tenantId, machines.id],
  });

/** Like `ofMachine`, for a counter of the machine. */
export const ofMachineCounter = (
  name: string,
  tenantId: AnyPgColumn,
  machineId: AnyPgColumn,
  counter: AnyPgColumn,
) =>
  foreignKey({
    name,
    columns: [tenantId, machineId, counter],
    foreignColumns: [
      machineCounters.tenantId,
      machineCounters.machineId,
      machineCounters.counter,
    ],
  });

/** Append-only. A wrong reading gets a row in `meter_reading_voids`. */
export const meterReadings = pgTable(
  'meter_readings',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    machineId: uuid('machine_id').notNull(),
    isReset: boolean('is_reset').notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    ofMachine('meter_readings_machine_fkey', table.tenantId, table.machineId),
    index('meter_readings_machine_idx').on(table.machineId, table.createdAt),
  ],
);

export const meterReadingValues = pgTable(
  'meter_reading_values',
  {
    readingId: uuid('reading_id')
      .notNull()
      .references(() => meterReadings.id),
    tenantId: tenantId(),
    counter: text().$type<Counter>().notNull(),
    value: bigint({ mode: 'number' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.readingId, table.counter] })],
);

export const meterReadingVoids = pgTable(
  'meter_reading_voids',
  {
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    /** Unique: a reading is voided once. */
    readingId: uuid('reading_id')
      .notNull()
      .unique()
      .references(() => meterReadings.id),
    reason: text().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
  },
  (table) => [enteredByUser(table.tenantId, table.enteredBy)],
);

/** Sheets that the Owner confirmed as wasted before a reading. */
export const wasteConfirmations = pgTable(
  'waste_confirmations',
  {
    /** Also the source of the stock movement. */
    id: uuid().primaryKey(),
    tenantId: tenantId(),
    readingId: uuid('reading_id')
      .notNull()
      .references(() => meterReadings.id),
    materialId: uuid('material_id')
      .notNull()
      .references(() => materials.id),
    sheets: integer().notNull(),
    enteredBy: enteredBy(),
    createdAt: createdAt(),
    /** When the sheets went back, because the number or a reading was wrong. */
    undoneAt: timestamp('undone_at', { withTimezone: true }),
  },
  (table) => [
    enteredByUser(table.tenantId, table.enteredBy),
    uniqueIndex('waste_confirmations_one_for_reading_idx')
      .on(table.readingId)
      .where(sql`${table.undoneAt} is null`),
  ],
);

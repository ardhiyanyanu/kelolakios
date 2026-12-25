import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  machineCounters,
  machines,
  meterReadings,
  meterReadingValues,
  meterReadingVoids,
  wasteConfirmations,
} from './machines.schema.js';

type MachineRow = Omit<typeof machines.$inferSelect, 'tenantId' | 'createdAt'>;
type ReadingValue = Pick<
  typeof meterReadingValues.$inferSelect,
  'counter' | 'value'
>;
type New<T extends { $inferInsert: object }> = Omit<
  T['$inferInsert'],
  'tenantId' | 'createdAt'
>;

@Injectable()
export class MachinesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** By name, with those that are retired. */
  list(tenantId: string): Promise<MachineRow[]> {
    return this.db
      .select({
        id: machines.id,
        name: machines.name,
        counting: machines.counting,
        materialId: machines.materialId,
        retired: machines.retired,
      })
      .from(machines)
      .where(eq(machines.tenantId, tenantId))
      .orderBy(asc(machines.name), asc(machines.id));
  }

  /** Does nothing when the ID exists. */
  async insert(
    tx: Transaction,
    tenantId: string,
    machine: MachineRow,
    counters: ReadingValue['counter'][],
  ) {
    const inserted = await tx
      .insert(machines)
      .values({ ...machine, tenantId })
      .onConflictDoNothing()
      .returning({ id: machines.id });
    if (inserted.length > 0) {
      await tx
        .insert(machineCounters)
        .values(
          counters.map((counter) => ({
            tenantId,
            machineId: machine.id,
            counter,
          })),
        );
    }
  }

  /** Does nothing when this Tenant has no such machine. */
  async update(
    tenantId: string,
    id: string,
    changes: Pick<MachineRow, 'name' | 'materialId' | 'retired'>,
  ) {
    await this.db
      .update(machines)
      .set(changes)
      .where(and(eq(machines.tenantId, tenantId), eq(machines.id, id)));
  }

  /** Lets no one else add or change its readings until the transaction ends. */
  async lock(
    tx: Transaction,
    tenantId: string,
    id: string,
  ): Promise<Pick<MachineRow, 'counting' | 'materialId'> | undefined> {
    const [machine] = await tx
      .select({
        counting: machines.counting,
        materialId: machines.materialId,
      })
      .from(machines)
      .where(and(eq(machines.tenantId, tenantId), eq(machines.id, id)))
      .for('update');
    return machine;
  }

  /**
   * Oldest first, with those that are voided. All of them: a machine is read
   * about once a week.
   */
  async listReadings(
    tenantId: string,
    machineId: string,
    tx: Database | Transaction = this.db,
  ) {
    const ofMachine = and(
      eq(meterReadings.tenantId, tenantId),
      eq(meterReadings.machineId, machineId),
    );
    const rows = await tx
      .select({
        reading: meterReadings,
        void: meterReadingVoids,
        waste: wasteConfirmations,
      })
      .from(meterReadings)
      .leftJoin(
        meterReadingVoids,
        eq(meterReadingVoids.readingId, meterReadings.id),
      )
      .leftJoin(
        wasteConfirmations,
        and(
          eq(wasteConfirmations.readingId, meterReadings.id),
          isNull(wasteConfirmations.undoneAt),
        ),
      )
      .where(ofMachine)
      .orderBy(asc(meterReadings.createdAt), asc(meterReadings.id));
    const values = await tx
      .select({
        readingId: meterReadingValues.readingId,
        counter: meterReadingValues.counter,
        value: meterReadingValues.value,
      })
      .from(meterReadingValues)
      .innerJoin(
        meterReadings,
        eq(meterReadings.id, meterReadingValues.readingId),
      )
      .where(ofMachine)
      // Black-and-white before colour.
      .orderBy(asc(meterReadingValues.counter));
    const valuesByReading = Map.groupBy(values, (value) => value.readingId);

    return rows.map((row) => ({
      ...row.reading,
      void: row.void,
      waste: row.waste,
      values: (valuesByReading.get(row.reading.id) ?? []).map(
        ({ counter, value }) => ({ counter, value }),
      ),
    }));
  }

  /** `false`: the ID already exists. */
  async insertReading(
    tx: Transaction,
    tenantId: string,
    reading: New<typeof meterReadings>,
    values: ReadingValue[],
  ) {
    const inserted = await tx
      .insert(meterReadings)
      .values({ ...reading, tenantId })
      .onConflictDoNothing()
      .returning({ id: meterReadings.id });
    if (inserted.length === 0) return false;
    await tx
      .insert(meterReadingValues)
      .values(
        values.map((value) => ({ ...value, tenantId, readingId: reading.id })),
      );
    return true;
  }

  /** `false`: the ID already exists. */
  async insertReadingVoid(
    tx: Transaction,
    tenantId: string,
    readingVoid: New<typeof meterReadingVoids>,
  ) {
    const inserted = await tx
      .insert(meterReadingVoids)
      .values({ ...readingVoid, tenantId })
      .onConflictDoNothing()
      .returning({ id: meterReadingVoids.id });
    return inserted.length > 0;
  }

  /** Also finds one that was undone. */
  async findWaste(tx: Transaction, tenantId: string, id: string) {
    const [waste] = await tx
      .select()
      .from(wasteConfirmations)
      .where(
        and(
          eq(wasteConfirmations.tenantId, tenantId),
          eq(wasteConfirmations.id, id),
        ),
      );
    return waste;
  }

  /** `false`: the ID already exists. */
  async insertWaste(
    tx: Transaction,
    tenantId: string,
    waste: New<typeof wasteConfirmations>,
  ) {
    const inserted = await tx
      .insert(wasteConfirmations)
      .values({ ...waste, tenantId })
      .onConflictDoNothing()
      .returning({ id: wasteConfirmations.id });
    return inserted.length > 0;
  }

  async undoWaste(tx: Transaction, tenantId: string, id: string) {
    await tx
      .update(wasteConfirmations)
      .set({ undoneAt: new Date() })
      .where(
        and(
          eq(wasteConfirmations.tenantId, tenantId),
          eq(wasteConfirmations.id, id),
        ),
      );
  }
}

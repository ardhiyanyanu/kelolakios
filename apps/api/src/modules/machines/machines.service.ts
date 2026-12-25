import {
  type ConfirmWaste,
  countersOf,
  type CreateMachine,
  type CreateReading,
  type Machine,
  type MeterReading,
  type SaveMachine,
  shopDay,
  type VoidInput,
} from '@kelolakios/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { DesignJobsService } from '../design-jobs/design-jobs.service.js';
import { SalesService } from '../sales/sales.service.js';
import { StockService } from '../stock/stock.service.js';
import { clickUses } from './domain/click-use.js';
import { MachinesRepository } from './machines.repository.js';

type StoredReading = Awaited<
  ReturnType<MachinesRepository['listReadings']>
>[number];

/** What a reading says about the time since the one before. */
export interface ReadingResult {
  /** The day at the shop of the reading. */
  day: string;
  use: MeterReading['use'];
  waste: { materialId: string; sheets: number } | null;
}

@Injectable()
export class MachinesService {
  constructor(
    private readonly repository: MachinesRepository,
    private readonly stock: StockService,
    private readonly sales: SalesService,
    private readonly designJobs: DesignJobsService,
    private readonly transactions: TransactionRunner,
  ) {}

  /** With those that are retired, which are marked. */
  list(tenantId: string): Promise<Machine[]> {
    return this.repository.list(tenantId);
  }

  async create(tenantId: string, input: CreateMachine): Promise<Machine> {
    await this.checkMaterial(tenantId, input.materialId);
    await this.transactions.run((tx) =>
      this.repository.insert(tx, tenantId, input, countersOf(input.counting)),
    );
    // Also finds the machine when this request was sent before.
    const machine = await this.find(tenantId, input.id);
    if (!machine) {
      throw new ConflictException('ID sudah dipakai.');
    }
    return machine;
  }

  async update(
    tenantId: string,
    id: string,
    input: SaveMachine,
  ): Promise<Machine> {
    await this.checkMaterial(tenantId, input.materialId);
    await this.repository.update(tenantId, id, input);
    return this.get(tenantId, id);
  }

  /** Newest first, with those that are voided. */
  async listReadings(
    tenantId: string,
    machineId: string,
  ): Promise<MeterReading[]> {
    await this.get(tenantId, machineId);
    const readings = await this.repository.listReadings(tenantId, machineId);
    const uses = await this.usesOf(tenantId, machineId, readings);
    return readings
      .map((reading) => toReading(reading, uses.get(reading.id) ?? null))
      .toReversed();
  }

  /** What the readings of a machine say, without those that are voided. */
  async results(tenantId: string, machineId: string): Promise<ReadingResult[]> {
    const readings = await this.repository.listReadings(tenantId, machineId);
    const uses = await this.usesOf(tenantId, machineId, readings);
    return readings.filter(isValid).map(({ id, createdAt, waste }) => ({
      day: shopDay(createdAt),
      use: uses.get(id) ?? null,
      waste,
    }));
  }

  read(
    tenantId: string,
    machineId: string,
    { values, ...input }: CreateReading,
    enteredBy: string,
  ): Promise<MeterReading[]> {
    return this.change(tenantId, machineId, async (tx, machine, readings) => {
      const before = readings.find((reading) => reading.id === input.id);
      if (before) {
        if (values.some((v) => valueOf(before, v.counter) !== v.value)) {
          throw new ConflictException(
            'Angka ini sudah tersimpan dengan isi yang berbeda.',
          );
        }
        return;
      }
      const counters = countersOf(machine.counting);
      if (
        values.length !== counters.length ||
        values.some((v) => !counters.includes(v.counter))
      ) {
        throw new BadRequestException('Isi semua penghitung mesin ini.');
      }
      const last = readings.findLast(isValid);
      if (
        last &&
        !input.isReset &&
        values.some((v) => v.value < valueOf(last, v.counter)!)
      ) {
        throw new ConflictException(
          'Angkanya lebih kecil dari yang terakhir. Periksa lagi, atau tandai bahwa penghitungnya direset.',
        );
      }
      await this.saved(
        this.repository.insertReading(
          tx,
          tenantId,
          { ...input, machineId, enteredBy },
          values,
        ),
      );
    });
  }

  /**
   * The waste before the next reading now covers a longer time. So what was
   * confirmed there is undone too, and has to be confirmed again.
   */
  voidReading(
    tenantId: string,
    machineId: string,
    readingId: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<MeterReading[]> {
    return this.change(tenantId, machineId, async (tx, _, readings) => {
      const reading = findReading(readings, readingId);
      if (reading.void) {
        if (reading.void.id === input.id) return;
        throw new ConflictException('Angka ini sudah dibatalkan.');
      }
      await this.saved(
        this.repository.insertReadingVoid(tx, tenantId, {
          ...input,
          readingId,
          enteredBy,
        }),
      );
      const valid = readings.filter(isValid);
      const next = valid[valid.indexOf(reading) + 1];
      for (const { waste } of next ? [reading, next] : [reading]) {
        if (waste) {
          await this.undoWaste(tx, tenantId, waste.id, input.reason, enteredBy);
        }
      }
    });
  }

  /** Takes the sheets off the stock. A second confirmation replaces the first. */
  confirmWaste(
    tenantId: string,
    machineId: string,
    readingId: string,
    input: ConfirmWaste,
    enteredBy: string,
  ): Promise<MeterReading[]> {
    return this.change(tenantId, machineId, async (tx, machine, readings) => {
      const reading = findReading(readings, readingId);
      const sentBefore = await this.repository.findWaste(tx, tenantId, input.id);
      if (sentBefore) {
        if (
          sentBefore.readingId !== readingId ||
          sentBefore.sheets !== input.sheets
        ) {
          throw new ConflictException(
            'Kertas terbuang ini sudah tersimpan dengan isi yang berbeda.',
          );
        }
        return;
      }
      const uses = await this.usesOf(tenantId, machineId, readings);
      if (!uses.has(readingId)) {
        throw new ConflictException(
          'Angka ini tidak punya pembanding, jadi kertas terbuangnya tidak bisa dihitung.',
        );
      }
      if (reading.waste) {
        await this.undoWaste(
          tx,
          tenantId,
          reading.waste.id,
          'Jumlah diperbaiki',
          enteredBy,
        );
      }
      await this.saved(
        this.repository.insertWaste(tx, tenantId, {
          ...input,
          readingId,
          materialId: machine.materialId,
          enteredBy,
        }),
      );
      if (input.sheets > 0) {
        await this.stock.takeWaste(tx, tenantId, {
          sourceId: input.id,
          materialId: machine.materialId,
          sheets: input.sheets,
          enteredBy,
        });
      }
    });
  }

  private async undoWaste(
    tx: Transaction,
    tenantId: string,
    wasteId: string,
    reason: string,
    enteredBy: string,
  ) {
    await this.repository.undoWaste(tx, tenantId, wasteId);
    await this.stock.returnWaste(tx, tenantId, wasteId, reason, enteredBy);
  }

  private async usesOf(
    tenantId: string,
    machineId: string,
    readings: StoredReading[],
  ) {
    const valid = readings.filter(isValid);
    const times = valid.map((reading) => reading.createdAt);
    return clickUses(
      valid,
      await this.sales.clicksBetween(tenantId, machineId, times),
      await this.designJobs.clicksBetween(tenantId, machineId, times),
    );
  }

  /** One change of the readings of a machine at a time. */
  private async change(
    tenantId: string,
    machineId: string,
    work: (
      tx: Transaction,
      machine: Pick<Machine, 'counting' | 'materialId'>,
      readings: StoredReading[],
    ) => Promise<void>,
  ): Promise<MeterReading[]> {
    await this.transactions.run(async (tx) => {
      const machine = await this.repository.lock(tx, tenantId, machineId);
      if (!machine) {
        throw new NotFoundException('Mesin tidak ditemukan.');
      }
      const readings = await this.repository.listReadings(
        tenantId,
        machineId,
        tx,
      );
      await work(tx, machine, readings);
    });
    return this.listReadings(tenantId, machineId);
  }

  private async saved(inserting: Promise<boolean>) {
    if (!(await inserting)) {
      throw new ConflictException('ID sudah dipakai.');
    }
  }

  private async checkMaterial(tenantId: string, materialId: string) {
    const items = await this.stock.listItems(tenantId);
    if (!items.some((i) => i.kind === 'material' && i.id === materialId)) {
      throw new NotFoundException('Bahan tidak ditemukan.');
    }
  }

  private async find(tenantId: string, id: string) {
    return (await this.list(tenantId)).find((machine) => machine.id === id);
  }

  private async get(tenantId: string, id: string): Promise<Machine> {
    const machine = await this.find(tenantId, id);
    if (!machine) {
      throw new NotFoundException('Mesin tidak ditemukan.');
    }
    return machine;
  }
}

const isValid = (reading: StoredReading) => reading.void === null;

const valueOf = (
  reading: StoredReading,
  counter: StoredReading['values'][number]['counter'],
) => reading.values.find((v) => v.counter === counter)?.value;

function findReading(readings: StoredReading[], id: string): StoredReading {
  const reading = readings.find((candidate) => candidate.id === id);
  if (!reading) {
    throw new NotFoundException('Angka penghitung tidak ditemukan.');
  }
  return reading;
}

function toReading(
  stored: StoredReading,
  use: MeterReading['use'],
): MeterReading {
  return {
    id: stored.id,
    createdAt: stored.createdAt.toISOString(),
    enteredBy: stored.enteredBy,
    isReset: stored.isReset,
    values: stored.values,
    use,
    wastedSheets: stored.waste?.sheets ?? null,
    void: stored.void && {
      reason: stored.void.reason,
      enteredBy: stored.void.enteredBy,
      createdAt: stored.void.createdAt.toISOString(),
    },
  };
}

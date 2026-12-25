import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lte,
  max,
  type SQL,
  sql,
} from 'drizzle-orm';
import { dayIn, intervalIn, sumOf } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  saleLineMaterials,
  saleLines,
  sales,
  saleVoids,
} from './sales.schema.js';

type NewSale = Omit<typeof sales.$inferInsert, 'tenantId' | 'createdAt'>;
type NewLine = Omit<
  typeof saleLines.$inferInsert,
  'tenantId' | 'saleId' | 'position'
> & {
  /** Only of a line that a machine worked on. */
  materials: { materialId: string; quantity: number }[];
};
type NewVoid = Omit<typeof saleVoids.$inferInsert, 'tenantId' | 'createdAt'>;

@Injectable()
export class SalesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(tx: Transaction, tenantId: string, id: string) {
    const [sale] = await this.find(
      tx,
      tenantId,
      and(eq(sales.tenantId, tenantId), eq(sales.id, id)),
    );
    return sale;
  }

  listByDay(tenantId: string, day: string) {
    return this.find(
      this.db,
      tenantId,
      and(eq(sales.tenantId, tenantId), eq(sales.day, day)),
    );
  }

  totalsByDay(tenantId: string, range: { from: string; to: string }) {
    return this.db
      .select({ day: sales.day, count: count(), amount: sumOf(sales.total) })
      .from(sales)
      .where(
        and(
          eq(sales.tenantId, tenantId),
          gte(sales.day, range.from),
          lte(sales.day, range.to),
        ),
      )
      .groupBy(sales.day);
  }

  voidsByDay(
    tenantId: string,
    range: { from: string; to: string },
    timeZone: string,
  ) {
    const day = dayIn(saleVoids.createdAt, timeZone);
    return this.db
      .select({ day, amount: sumOf(sales.total) })
      .from(saleVoids)
      .innerJoin(sales, eq(sales.id, saleVoids.saleId))
      .where(
        and(
          eq(saleVoids.tenantId, tenantId),
          gte(day, range.from),
          lte(day, range.to),
        ),
      )
      .groupBy(sql`1`);
  }

  /** By the interval between these times. Without Sales that are voided. */
  clicksBetween(tenantId: string, machineId: string, times: Date[]) {
    const interval = intervalIn(sales.createdAt, times);
    return this.db
      .select({
        interval,
        // Never null together with a machine.
        counter: sql<
          NonNullable<typeof saleLines.$inferSelect.counter>
        >`${saleLines.counter}`,
        clicks: sumOf(saleLines.clicks),
      })
      .from(saleLines)
      .innerJoin(sales, eq(sales.id, saleLines.saleId))
      .leftJoin(saleVoids, eq(saleVoids.saleId, sales.id))
      .where(
        and(
          eq(saleLines.tenantId, tenantId),
          eq(saleLines.machineId, machineId),
          gte(sales.createdAt, times[0]!),
          isNull(saleVoids.id),
        ),
      )
      .groupBy(sql`1`, saleLines.counter);
  }

  /** What each machine brought in, by day. Without Sales that are voided. */
  machineRevenue(tenantId: string, range: { from: string; to: string }) {
    return this.db
      .select({
        machineId: sql<string>`${saleLines.machineId}`,
        day: sales.day,
        amount: sumOf(saleLines.revenue),
      })
      .from(saleLines)
      .innerJoin(sales, eq(sales.id, saleLines.saleId))
      .leftJoin(saleVoids, eq(saleVoids.saleId, sales.id))
      .where(
        and(
          eq(saleLines.tenantId, tenantId),
          isNotNull(saleLines.machineId),
          gte(sales.day, range.from),
          lte(sales.day, range.to),
          isNull(saleVoids.id),
        ),
      )
      .groupBy(saleLines.machineId, sales.day);
  }

  /** What each machine used up, by day. Without Sales that are voided. */
  machineMaterials(tenantId: string, range: { from: string; to: string }) {
    return this.db
      .select({
        machineId: sql<string>`${saleLines.machineId}`,
        day: sales.day,
        materialId: saleLineMaterials.materialId,
        quantity: sumOf(saleLineMaterials.quantity),
      })
      .from(saleLineMaterials)
      .innerJoin(
        saleLines,
        and(
          eq(saleLines.saleId, saleLineMaterials.saleId),
          eq(saleLines.position, saleLineMaterials.position),
        ),
      )
      .innerJoin(sales, eq(sales.id, saleLines.saleId))
      .leftJoin(saleVoids, eq(saleVoids.saleId, sales.id))
      .where(
        and(
          eq(saleLineMaterials.tenantId, tenantId),
          isNotNull(saleLines.machineId),
          gte(sales.day, range.from),
          lte(sales.day, range.to),
          isNull(saleVoids.id),
        ),
      )
      .groupBy(saleLines.machineId, sales.day, saleLineMaterials.materialId);
  }

  /** Call only while the open Cash Session is locked, so no number repeats. */
  async nextDailyNumber(tx: Transaction, tenantId: string, day: string) {
    const [row] = await tx
      .select({ last: max(sales.dailyNumber) })
      .from(sales)
      .where(and(eq(sales.tenantId, tenantId), eq(sales.day, day)));
    return (row?.last ?? 0) + 1;
  }

  /** `false`: the ID already exists. */
  async insertSale(
    tx: Transaction,
    tenantId: string,
    sale: NewSale,
    lines: NewLine[],
  ) {
    const inserted = await tx
      .insert(sales)
      .values({ ...sale, tenantId })
      .onConflictDoNothing({ target: sales.id })
      .returning({ id: sales.id });
    if (inserted.length === 0) {
      return false;
    }
    await tx
      .insert(saleLines)
      .values(
        lines.map((line, position) => ({
          ...line,
          position,
          saleId: sale.id,
          tenantId,
        })),
      );
    const materials = lines.flatMap((line, position) =>
      line.materials.map((use) => ({
        ...use,
        position,
        saleId: sale.id,
        tenantId,
      })),
    );
    if (materials.length > 0) {
      await tx.insert(saleLineMaterials).values(materials);
    }
    return true;
  }

  async insertVoid(tx: Transaction, tenantId: string, saleVoid: NewVoid) {
    await tx.insert(saleVoids).values({ ...saleVoid, tenantId });
  }

  private async find(
    db: Database | Transaction,
    tenantId: string,
    where: SQL | undefined,
  ) {
    const rows = await db
      .select({ sale: sales, void: saleVoids })
      .from(sales)
      .leftJoin(saleVoids, eq(saleVoids.saleId, sales.id))
      .where(where)
      .orderBy(desc(sales.day), desc(sales.dailyNumber));
    if (rows.length === 0) {
      return [];
    }

    const lines = await db
      .select()
      .from(saleLines)
      .where(
        and(
          eq(saleLines.tenantId, tenantId),
          inArray(
            saleLines.saleId,
            rows.map((row) => row.sale.id),
          ),
        ),
      )
      .orderBy(asc(saleLines.position));
    const linesBySale = Map.groupBy(lines, (line) => line.saleId);

    return rows.map((row) => ({
      ...row.sale,
      void: row.void,
      lines: linesBySale.get(row.sale.id) ?? [],
    }));
  }
}

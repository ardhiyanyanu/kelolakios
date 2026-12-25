import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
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
import { dayIn } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import { cashEntries, cashSessions } from './cash-session.schema.js';

type Entry = Omit<typeof cashEntries.$inferSelect, 'tenantId' | 'createdAt'>;

@Injectable()
export class CashSessionRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findOpen(tenantId: string) {
    const [session] = await this.select(
      this.db,
      and(eq(cashSessions.tenantId, tenantId), isNull(cashSessions.closedAt)),
    );
    return session;
  }

  async findById(tx: Transaction, tenantId: string, id: string) {
    const [session] = await this.select(
      tx,
      and(eq(cashSessions.tenantId, tenantId), eq(cashSessions.id, id)),
    );
    return session;
  }

  /**
   * Finds the open session and keeps it open until the transaction ends.
   * Everything that changes the drawer goes through here, one at a time.
   */
  async lockOpen(tx: Transaction, tenantId: string) {
    const [session] = await tx
      .select({ id: cashSessions.id })
      .from(cashSessions)
      .where(
        and(eq(cashSessions.tenantId, tenantId), isNull(cashSessions.closedAt)),
      )
      .for('update');
    return session;
  }

  listClosed(tenantId: string, before: Date | undefined, limit: number) {
    return this.select(
      this.db,
      and(
        eq(cashSessions.tenantId, tenantId),
        isNotNull(cashSessions.closedAt),
        before && lt(cashSessions.openedAt, before),
      ),
    )
      .orderBy(desc(cashSessions.openedAt))
      .limit(limit);
  }

  /** Closed sessions by the day at the shop on which they were opened. */
  listClosedInRange(
    tenantId: string,
    range: { from: string; to: string },
    timeZone: string,
  ) {
    const day = dayIn(cashSessions.openedAt, timeZone);
    return this.select(
      this.db,
      and(
        eq(cashSessions.tenantId, tenantId),
        isNotNull(cashSessions.closedAt),
        gte(day, range.from),
        lte(day, range.to),
      ),
    );
  }

  /** `false`: the ID exists, or another session is open. */
  async insertSession(
    tx: Transaction,
    session: {
      id: string;
      tenantId: string;
      openingCash: number;
      openedBy: string;
    },
  ) {
    const inserted = await tx
      .insert(cashSessions)
      .values(session)
      .onConflictDoNothing()
      .returning({ id: cashSessions.id });
    return inserted.length > 0;
  }

  async close(
    tx: Transaction,
    tenantId: string,
    id: string,
    count: { countedCash: number; closedBy: string },
  ) {
    await tx
      .update(cashSessions)
      .set({ ...count, closedAt: new Date() })
      .where(
        and(
          eq(cashSessions.tenantId, tenantId),
          eq(cashSessions.id, id),
          isNull(cashSessions.closedAt),
        ),
      );
  }

  /** `false`: the ID already exists. */
  async insertEntry(tx: Transaction, tenantId: string, entry: Entry) {
    const inserted = await tx
      .insert(cashEntries)
      .values({ ...entry, tenantId })
      .onConflictDoNothing()
      .returning({ id: cashEntries.id });
    return inserted.length > 0;
  }

  async entryExists(tx: Transaction, tenantId: string, id: string) {
    const found = await tx
      .select({ id: cashEntries.id })
      .from(cashEntries)
      .where(and(eq(cashEntries.tenantId, tenantId), eq(cashEntries.id, id)));
    return found.length > 0;
  }

  /** Newest first, only cash-in and cash-out. */
  listManualEntries(tenantId: string, cashSessionId: string) {
    return this.db
      .select({
        id: cashEntries.id,
        kind: cashEntries.kind,
        amount: cashEntries.amount,
        note: cashEntries.note,
        enteredBy: cashEntries.enteredBy,
        createdAt: cashEntries.createdAt,
      })
      .from(cashEntries)
      .where(
        and(
          eq(cashEntries.tenantId, tenantId),
          eq(cashEntries.cashSessionId, cashSessionId),
          inArray(cashEntries.kind, ['cash-in', 'cash-out']),
        ),
      )
      .orderBy(desc(cashEntries.createdAt));
  }

  private select(db: Database | Transaction, where: SQL | undefined) {
    const entries = sql`(
      select coalesce(sum(${cashEntries.amount}), 0) from ${cashEntries}
      where ${cashEntries.cashSessionId} = ${cashSessions.id}
        and ${cashEntries.tenantId} = ${cashSessions.tenantId}
    )`;
    return db
      .select({
        id: cashSessions.id,
        openedAt: cashSessions.openedAt,
        openedBy: cashSessions.openedBy,
        openingCash: cashSessions.openingCash,
        closedAt: cashSessions.closedAt,
        closedBy: cashSessions.closedBy,
        countedCash: cashSessions.countedCash,
        expectedCash: sql`${cashSessions.openingCash} + ${entries}`.mapWith(
          Number,
        ),
      })
      .from(cashSessions)
      .where(where)
      .$dynamic();
  }
}

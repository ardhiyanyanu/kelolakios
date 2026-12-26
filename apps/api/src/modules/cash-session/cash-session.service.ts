import {
  type CashEntryKind,
  type CashSession,
  type CashSessionPage,
  type CreateCashEntry,
  type CurrentCashSession,
  type DayRange,
  type OpenCashSession,
  SHOP_TIME_ZONE,
  shopDay,
} from '@kelolakios/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { CashSessionRepository } from './cash-session.repository.js';

const PAGE_SIZE = 30;

interface SessionRow {
  id: string;
  openedAt: Date;
  openedBy: string | null;
  openingCash: number;
  expectedCash: number;
  closedAt: Date | null;
  closedBy: string | null;
  countedCash: number | null;
}

@Injectable()
export class CashSessionService {
  constructor(
    private readonly repository: CashSessionRepository,
    private readonly transactions: TransactionRunner,
  ) {}

  async getCurrent(tenantId: string): Promise<CurrentCashSession> {
    const session = await this.repository.findOpen(tenantId);
    if (!session) {
      return { session: null, entries: [] };
    }
    const entries = await this.repository.listManualEntries(
      tenantId,
      session.id,
    );
    return {
      session: toCashSession(session),
      entries: entries.map((entry) => ({
        ...entry,
        createdAt: entry.createdAt.toISOString(),
      })),
    };
  }

  async isOpen(tenantId: string): Promise<boolean> {
    return (await this.repository.findOpen(tenantId)) !== undefined;
  }

  async listClosed(tenantId: string, before?: string): Promise<CashSessionPage> {
    const rows = await this.repository.listClosed(
      tenantId,
      before === undefined ? undefined : new Date(before),
      PAGE_SIZE + 1,
    );
    return {
      sessions: rows.slice(0, PAGE_SIZE).map(toCashSession),
      hasMore: rows.length > PAGE_SIZE,
    };
  }

  open(
    tenantId: string,
    input: OpenCashSession,
    openedBy: string,
  ): Promise<CashSession> {
    return this.transactions.run(async (tx) => {
      await this.repository.insertSession(tx, {
        ...input,
        tenantId,
        openedBy,
      });
      // Also finds the session when this request was sent before.
      const session = await this.repository.findById(tx, tenantId, input.id);
      if (!session) {
        throw new ConflictException(
          'Masih ada sesi kas yang terbuka. Tutup dulu sesi itu.',
        );
      }
      return toCashSession(session);
    });
  }

  close(
    tenantId: string,
    id: string,
    countedCash: number,
    closedBy: string,
  ): Promise<CashSession> {
    return this.transactions.run(async (tx) => {
      // Waits for a Sale that is being saved, so that it is counted.
      await this.repository.lockOpen(tx, tenantId);
      await this.repository.close(tx, tenantId, id, {
        countedCash,
        closedBy,
      });
      const session = await this.repository.findById(tx, tenantId, id);
      if (!session) {
        throw new NotFoundException('Sesi kas tidak ditemukan.');
      }
      if (session.countedCash !== countedCash) {
        throw new ConflictException('Sesi kas ini sudah ditutup.');
      }
      return toCashSession(session);
    });
  }

  async addManualEntry(
    tenantId: string,
    { id, kind, amount, note }: CreateCashEntry,
    enteredBy: string,
  ): Promise<void> {
    await this.transactions.run(async (tx) => {
      if (await this.repository.entryExists(tx, tenantId, id)) {
        return;
      }
      const cashSessionId = await this.lockOpen(tx, tenantId);
      await this.addEntry(tx, tenantId, {
        id,
        cashSessionId,
        kind,
        amount: kind === 'cash-out' ? -amount : amount,
        note,
        enteredBy,
      });
    });
  }

  /**
   * The ID of the open session, which stays open until the transaction ends.
   * Refused when no session is open.
   */
  async lockOpen(tx: Transaction, tenantId: string): Promise<string> {
    const id = await this.lockOpenIfAny(tx, tenantId);
    if (id === undefined) {
      throw new ConflictException('Sesi kas belum dibuka.');
    }
    return id;
  }

  /** The same, but `undefined` when no session is open. */
  async lockOpenIfAny(
    tx: Transaction,
    tenantId: string,
  ): Promise<string | undefined> {
    return (await this.repository.lockOpen(tx, tenantId))?.id;
  }

  /** Counted minus expected, of the closed sessions opened on each day. */
  async differencesByDay(
    tenantId: string,
    range: DayRange,
  ): Promise<Map<string, number>> {
    const rows = await this.repository.listClosedInRange(
      tenantId,
      range,
      SHOP_TIME_ZONE,
    );
    const byDay = new Map<string, number>();
    for (const row of rows.map(toCashSession)) {
      const day = shopDay(row.openedAt);
      byDay.set(day, (byDay.get(day) ?? 0) + (row.closed?.difference ?? 0));
    }
    return byDay;
  }

  /** Call `lockOpen` first, in the same transaction. */
  async addEntry(
    tx: Transaction,
    tenantId: string,
    entry: {
      id: string;
      cashSessionId: string;
      kind: CashEntryKind;
      amount: number;
      note: string;
      enteredBy: string;
    },
  ): Promise<void> {
    if (await this.repository.insertEntry(tx, tenantId, entry)) {
      return;
    }
    // The same request, sent twice at once, was saved while this one waited.
    if (!(await this.repository.entryExists(tx, tenantId, entry.id))) {
      throw new ConflictException('ID sudah dipakai.');
    }
  }
}

function toCashSession(row: SessionRow): CashSession {
  return {
    id: row.id,
    openedAt: row.openedAt.toISOString(),
    openedBy: row.openedBy,
    openingCash: row.openingCash,
    expectedCash: row.expectedCash,
    closed:
      row.closedAt === null || row.countedCash === null
        ? null
        : {
            closedAt: row.closedAt.toISOString(),
            closedBy: row.closedBy,
            countedCash: row.countedCash,
            difference: row.countedCash - row.expectedCash,
          },
  };
}

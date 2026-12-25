import { z } from 'zod';
import {
  idSchema,
  noteSchema,
  positiveRupiahSchema,
  rupiahSchema,
} from './common.js';

export const openCashSessionSchema = z.object({
  id: idSchema,
  openingCash: rupiahSchema,
});
export type OpenCashSession = z.infer<typeof openCashSessionSchema>;

export const closeCashSessionSchema = z.object({ countedCash: rupiahSchema });
export type CloseCashSession = z.infer<typeof closeCashSessionSchema>;

/** Cash put in or taken out that is not a Sale. Left out of profit and loss. */
export const createCashEntrySchema = z.object({
  id: idSchema,
  kind: z.enum(['cash-in', 'cash-out']),
  amount: positiveRupiahSchema,
  note: noteSchema,
});
export type CreateCashEntry = z.infer<typeof createCashEntrySchema>;

export type CashEntryKind =
  | CreateCashEntry['kind']
  | 'sale'
  | 'void'
  | 'expense'
  | 'expense-void'
  | 'job-payment'
  | 'job-payment-void'
  | 'job-refund';

export interface CashEntry {
  id: string;
  kind: CashEntryKind;
  /** Negative when the cash leaves the drawer. */
  amount: number;
  note: string;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
}

export interface CashSession {
  id: string;
  openedAt: string;
  /** The username. `null`: made before the app recorded it. */
  openedBy: string | null;
  openingCash: number;
  /** The opening cash plus every entry. */
  expectedCash: number;
  /** `null` while the session is open. */
  closed: {
    closedAt: string;
    closedBy: string | null;
    countedCash: number;
    /** Counted minus expected: negative when cash is missing. */
    difference: number;
  } | null;
}

/** Response of GET /cash-sessions/current. */
export interface CurrentCashSession {
  session: CashSession | null;
  /** Newest first, only cash-in and cash-out. */
  entries: CashEntry[];
}

/** Response of GET /cash-sessions: closed sessions, newest first. */
export interface CashSessionPage {
  sessions: CashSession[];
  hasMore: boolean;
}

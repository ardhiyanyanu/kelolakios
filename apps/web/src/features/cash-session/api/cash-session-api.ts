import type {
  CashSession,
  CashSessionPage,
  CreateCashEntry,
  CurrentCashSession,
  OpenCashSession,
} from '@kelolakios/shared';
import { getJson, postJson } from '@/lib/http-client';

export const getCurrentCashSession = () =>
  getJson<CurrentCashSession>('/cash-sessions/current');

/** Closed sessions opened before this time, newest first. */
export const getClosedCashSessions = (before: string | null) =>
  getJson<CashSessionPage>(
    `/cash-sessions${before ? `?before=${encodeURIComponent(before)}` : ''}`,
  );

export const openCashSession = (input: OpenCashSession) =>
  postJson<CashSession>('/cash-sessions', input);

export const closeCashSession = (input: { id: string; countedCash: number }) =>
  postJson<CashSession>(`/cash-sessions/${input.id}/close`, {
    countedCash: input.countedCash,
  });

export const createCashEntry = (input: CreateCashEntry) =>
  postJson<void>('/cash-sessions/current/entries', input);

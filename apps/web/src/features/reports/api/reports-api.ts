import type {
  DailySalesReport,
  DayRange,
  MachineReport,
  ProfitLoss,
} from '@kelolakios/shared';
import { getJson } from '@/lib/http-client';

export const getProfitLoss = ({ from, to }: DayRange) =>
  getJson<ProfitLoss>(`/reports/profit-loss?from=${from}&to=${to}`);

export const getDailySales = ({ from, to }: DayRange) =>
  getJson<DailySalesReport>(`/reports/daily-sales?from=${from}&to=${to}`);

export const getMachineReport = (month: string) =>
  getJson<MachineReport>(`/reports/machines?month=${month}`);

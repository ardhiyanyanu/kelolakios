import type { DayRange } from '@kelolakios/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { downloadExcel } from '@/lib/excel';
import {
  getDailySales,
  getMachineReport,
  getProfitLoss,
} from '../api/reports-api';
import { type AnyReportTable, toExcelSheet } from './report-table';

const queryKey = ['reports'];

export function useProfitLoss(range: DayRange) {
  return useQuery({
    queryKey: [...queryKey, 'profit-loss', range],
    queryFn: () => getProfitLoss(range),
  });
}

export function useDailySales(range: DayRange) {
  return useQuery({
    queryKey: [...queryKey, 'daily-sales', range],
    queryFn: () => getDailySales(range),
  });
}

export function useMachineReport(month: string) {
  return useQuery({
    queryKey: [...queryKey, 'machines', month],
    queryFn: () => getMachineReport(month),
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: ({
      fileName,
      tables,
    }: {
      fileName: string;
      tables: AnyReportTable[];
    }) => downloadExcel(fileName, tables.map(toExcelSheet)),
  });
}

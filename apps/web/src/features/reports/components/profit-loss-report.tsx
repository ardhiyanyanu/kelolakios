import type { DayRange, ProfitLossDay } from '@kelolakios/shared';
import { useState } from 'react';
import { DateRange, thisMonth } from '@/components/date-range';
import { QueryContent } from '@/components/query-content';
import { SummaryCard, SummaryCards } from '@/components/summary-card';
import { formatRupiah } from '@/lib/format';
import { type ReportColumn, toTable } from '../hooks/report-table';
import { useProfitLoss } from '../hooks/use-reports';
import { ReportView } from './report-view';

const AMOUNTS: ReportColumn<Omit<ProfitLossDay, 'day'>>[] = [
  { label: 'Penjualan', type: 'rupiah', value: (d) => d.sales },
  { label: 'Penjualan dibatalkan', type: 'rupiah', value: (d) => -d.saleVoids },
  { label: 'Pembayaran desain', type: 'rupiah', value: (d) => d.jobPayments },
  { label: 'Desain dikembalikan', type: 'rupiah', value: (d) => -d.jobReturns },
  { label: 'Pemasukan', type: 'rupiah', value: (d) => d.income },
  { label: 'Pengeluaran', type: 'rupiah', value: (d) => d.expenses },
  { label: 'Laba', type: 'rupiah', value: (d) => d.profit },
];

export function ProfitLossReport() {
  const [range, setRange] = useState<DayRange>(thisMonth);

  return (
    <>
      <DateRange value={range} onChange={setRange} />
      <QueryContent query={useProfitLoss(range)}>
        {({ days, total, expensesByCategory }) => (
          <>
            <SummaryCards>
              <SummaryCard label="Pemasukan" tone="green">
                {formatRupiah(total.income)}
              </SummaryCard>
              <SummaryCard label="Pengeluaran" tone="red">
                {formatRupiah(total.expenses)}
              </SummaryCard>
              <SummaryCard
                label={total.profit < 0 ? 'Rugi' : 'Laba'}
                tone={total.profit < 0 ? 'orange' : 'blue'}
              >
                {formatRupiah(Math.abs(total.profit))}
              </SummaryCard>
            </SummaryCards>
            <p className="text-sm text-muted-foreground">
              Uang yang diterima dikurangi pengeluaran. Kas masuk dan kas keluar
              tidak dihitung.
            </p>
            <ReportView
              fileName={`Laba rugi ${range.from} sampai ${range.to}`}
              tables={[
                toTable({
                  title: 'Pengeluaran per kategori',
                  columns: [
                    {
                      label: 'Kategori',
                      type: 'text',
                      value: (row) => row.category,
                    },
                    {
                      label: 'Jumlah',
                      type: 'rupiah',
                      value: (row) => row.amount,
                    },
                  ],
                  rows: expensesByCategory,
                  total: ['Total', total.expenses],
                }),
                toTable({
                  title: 'Per hari',
                  columns: [
                    { label: 'Tanggal', type: 'day', value: (d) => d.day },
                    ...AMOUNTS,
                  ],
                  rows: days,
                  total: ['Total', ...AMOUNTS.map((c) => c.value(total))],
                }),
              ]}
            />
          </>
        )}
      </QueryContent>
    </>
  );
}

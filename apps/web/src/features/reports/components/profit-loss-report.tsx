import type { DayRange, ProfitLossDay } from '@kelolakios/shared';
import { useState } from 'react';
import { DateRange, thisMonth } from '@/components/date-range';
import { QueryContent } from '@/components/query-content';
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
            <dl className="grid grid-cols-2 gap-3 rounded-xl border p-4 md:grid-cols-3">
              <Figure label="Pemasukan" amount={total.income} />
              <Figure label="Pengeluaran" amount={total.expenses} />
              <Figure
                label={total.profit < 0 ? 'Rugi' : 'Laba'}
                amount={Math.abs(total.profit)}
              />
            </dl>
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

function Figure({ label, amount }: { label: string; amount: number }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-bold tabular-nums">{formatRupiah(amount)}</dd>
    </div>
  );
}

import type { DailySales, DayRange } from '@kelolakios/shared';
import { useState } from 'react';
import { DateRange, thisMonth } from '@/components/date-range';
import { QueryContent } from '@/components/query-content';
import { type ReportColumn, toTable } from '../hooks/report-table';
import { useDailySales } from '../hooks/use-reports';
import { ReportView } from './report-view';

const AMOUNTS: ReportColumn<Omit<DailySales, 'day'>>[] = [
  { label: 'Transaksi', type: 'number', value: (d) => d.saleCount },
  { label: 'Penjualan', type: 'rupiah', value: (d) => d.sales },
  { label: 'Dibatalkan', type: 'rupiah', value: (d) => -d.saleVoids },
  { label: 'Pembayaran desain', type: 'rupiah', value: (d) => d.jobPayments },
  { label: 'Desain dikembalikan', type: 'rupiah', value: (d) => -d.jobReturns },
  { label: 'Selisih kas', type: 'rupiah', value: (d) => d.cashDifference },
];

export function DailySalesReport() {
  const [range, setRange] = useState<DayRange>(thisMonth);

  return (
    <>
      <DateRange value={range} onChange={setRange} />
      <p className="text-sm text-muted-foreground">
        Selisih kas minus berarti uang di laci kurang. Tanda – berarti belum ada
        sesi kas yang ditutup.
      </p>
      <QueryContent query={useDailySales(range)}>
        {({ days, total }) => (
          <ReportView
            fileName={`Penjualan harian ${range.from} sampai ${range.to}`}
            tables={[
              toTable({
                title: 'Penjualan harian',
                columns: [
                  { label: 'Tanggal', type: 'day', value: (d) => d.day },
                  ...AMOUNTS,
                ],
                rows: days,
                total: ['Total', ...AMOUNTS.map((c) => c.value(total))],
              }),
            ]}
          />
        )}
      </QueryContent>
    </>
  );
}

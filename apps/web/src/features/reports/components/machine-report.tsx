import {
  type MachineResult,
  moveMonth,
  shopToday,
} from '@kelolakios/shared';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';
import { Notice } from '@/components/notice';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatMonth } from '@/lib/format';
import { totalOf, wastePart } from '../hooks/machine-totals';
import { type ReportColumn, toTable } from '../hooks/report-table';
import { useMachineReport } from '../hooks/use-reports';
import { ReportView } from './report-view';

const UNKNOWN = 'Belum diketahui';

const COLUMNS: ReportColumn<Omit<MachineResult, 'machineId' | 'name'>>[] = [
  { label: 'Pemasukan', type: 'rupiah', value: (m) => m.revenue },
  {
    label: 'Kertas terjual',
    type: 'rupiah',
    value: (m) => m.soldMaterial ?? UNKNOWN,
  },
  {
    label: 'Kertas terbuang',
    type: 'rupiah',
    value: (m) => m.wastedMaterial ?? UNKNOWN,
  },
  { label: 'Pengeluaran', type: 'rupiah', value: (m) => m.expenses },
  { label: 'Hasil', type: 'rupiah', value: (m) => m.result ?? UNKNOWN },
  { label: 'Klik desain', type: 'number', value: (m) => m.jobClicks },
  { label: 'Klik terjual', type: 'number', value: (m) => m.soldClicks },
  { label: 'Klik terbuang', type: 'number', value: (m) => m.wasteClicks },
  { label: 'Semua klik', type: 'number', value: (m) => m.clicks },
  { label: 'Bagian terbuang', type: 'percent', value: wastePart },
];

const tableOf = (title: string, rows: MachineResult[]) =>
  toTable({
    title,
    columns: [{ label: 'Mesin', type: 'text', value: (m) => m.name }, ...COLUMNS],
    rows,
    total: ['Total', ...COLUMNS.map((c) => c.value(totalOf(rows)))],
  });

export function MachineReport() {
  const thisMonth = shopToday().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  return (
    <>
      <div role="group" aria-label="Bulan" className="flex items-center gap-2">
        <Button
          variant="outline"
          className="size-11"
          aria-label="Bulan sebelumnya"
          onClick={() => setMonth(moveMonth(month, -1))}
        >
          <ChevronLeftIcon />
        </Button>
        <strong className="min-w-36 text-center" aria-live="polite">
          {formatMonth(month)}
        </strong>
        <Button
          variant="outline"
          className="size-11"
          aria-label="Bulan berikutnya"
          disabled={month >= thisMonth}
          onClick={() => setMonth(moveMonth(month, 1))}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Uang pesanan desain tidak dihitung sebagai pemasukan mesin. Mesin yang
        banyak dipakai untuk desain terlihat lebih rendah hasilnya daripada
        sebenarnya; lihat klik desain di sebelahnya. Klik dihitung di antara dua
        angka penghitung, pada bulan angka yang kedua. Tanda – berarti belum ada
        dua angka untuk dibandingkan.
      </p>
      <QueryContent query={useMachineReport(month)}>
        {({ since, ofMonth, ofThreeMonths, withoutCost }) => (
          <>
            {withoutCost.length > 0 && (
              <Notice role="status">
                Harga beli belum diketahui:{' '}
                {withoutCost.map(({ name }) => name).join(', ')}. Isi lewat
                Terima barang di menu Stok. Harga berlaku sejak tanggal
                pembelian itu.
              </Notice>
            )}
            <ReportView
              fileName={`Mesin ${month}`}
              tables={[
                tableOf(formatMonth(month), ofMonth),
                // Without "/" or ":", which Excel refuses in the name of a sheet.
                tableOf(
                  `3 bulan ${since} sampai ${month}`,
                  ofThreeMonths,
                ),
              ]}
            />
          </>
        )}
      </QueryContent>
    </>
  );
}

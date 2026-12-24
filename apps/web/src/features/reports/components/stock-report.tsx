import { isLow, shopToday, type StockItem } from '@kelolakios/shared';
import { QueryContent } from '@/components/query-content';
import { useStock } from '@/features/stock';
import { toTable } from '../hooks/report-table';
import { ReportView } from './report-view';

function describe(item: StockItem): string {
  if (!item.started) return 'Stok awal belum diisi';
  return isLow(item) ? 'Stok menipis' : '';
}

export function StockReport() {
  return (
    <QueryContent query={useStock()}>
      {(items) => (
        <ReportView
          fileName={`Stok ${shopToday()}`}
          tables={[
            toTable({
              title: 'Stok saat ini',
              columns: [
                { label: 'Nama', type: 'text', value: (item) => item.name },
                {
                  label: 'Jenis',
                  type: 'text',
                  value: (item) => (item.kind === 'goods' ? 'Barang' : 'Bahan'),
                },
                {
                  label: 'Stok',
                  type: 'number',
                  value: (item) => (item.started ? item.quantity : null),
                },
                { label: 'Satuan', type: 'text', value: (item) => item.unit },
                {
                  label: 'Batas menipis',
                  type: 'number',
                  value: (item) => item.lowStockLevel,
                },
                { label: 'Keterangan', type: 'text', value: describe },
              ],
              rows: items.filter((item) => !item.retired),
            }),
          ]}
        />
      )}
    </QueryContent>
  );
}

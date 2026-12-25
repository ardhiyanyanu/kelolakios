import type {
  StockItem,
  StockKind,
  StockMovementKind,
} from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatNumber } from '@/lib/format';
import { useStockMovements } from '../hooks/use-stock';

const LABELS: Record<StockMovementKind, string> = {
  start: 'Stok awal',
  adjustment: 'Penyesuaian',
  purchase: 'Barang masuk',
  'purchase-void': 'Barang masuk dibatalkan',
  sale: 'Terjual',
  'sale-void': 'Transaksi dibatalkan',
  waste: 'Terbuang di mesin',
  'waste-void': 'Terbuang dibatalkan',
};

const describe = (kind: StockMovementKind, item: StockKind) =>
  kind === 'sale' && item === 'material' ? 'Terpakai' : LABELS[kind];

/** Every change of the quantity: when, why and by whom. */
export function StockHistory({ item }: { item: StockItem }) {
  const history = useStockMovements(item.id);
  const movements = history.data?.pages.flatMap((page) => page.movements) ?? [];

  return (
    <section aria-label={`Riwayat ${item.name}`} className="flex flex-col gap-2">
      <h3 className="font-bold">Riwayat</h3>
      {history.isPending && <p role="status">Memuat…</p>}
      {history.isSuccess && movements.length === 0 && (
        <p className="text-muted-foreground">Belum ada perubahan stok.</p>
      )}
      <ul className="divide-y">
        {movements.map((movement) => (
          <li key={movement.id} className="flex gap-3 py-2">
            <div className="min-w-0 flex-1 break-words">
              <p>
                {describe(movement.kind, item.kind)}
                {movement.reason && `: ${movement.reason}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(movement.createdAt)}
                <EnteredBy username={movement.enteredBy} />
              </p>
            </div>
            <strong className="tabular-nums">
              {movement.change > 0 && '+'}
              {formatNumber(movement.change)}
            </strong>
          </li>
        ))}
      </ul>
      <ErrorText error={history.error} />
      {(history.hasNextPage || history.isError) && (
        <Button
          variant="outline"
          className="h-11"
          disabled={history.isFetching}
          onClick={() =>
            void (history.data ? history.fetchNextPage() : history.refetch())
          }
        >
          {history.isError ? 'Coba lagi' : 'Muat lebih banyak'}
        </Button>
      )}
    </section>
  );
}

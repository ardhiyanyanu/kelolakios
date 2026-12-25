import type { StockItem } from '@kelolakios/shared';
import { useState } from 'react';
import { Badge } from '@/components/badge';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { AdjustForm } from './adjust-form';
import { HistoryDialog } from './history-dialog';
import { ItemForm } from './item-form';
import { PurchaseForm } from './purchase-form';
import { StartForm } from './start-form';
import { StockQuantity } from './stock-quantity';

type Opened =
  | { form: 'purchase' | 'new-material' }
  | { form: 'start' | 'adjust' | 'history' | 'edit'; item: StockItem };

const GROUPS = [
  {
    kind: 'goods',
    title: 'Barang',
    empty: 'Belum ada barang. Tambahkan di menu Harga.',
  },
  {
    kind: 'material',
    title: 'Bahan',
    empty: 'Belum ada bahan, misalnya kertas A4.',
  },
] as const;

export function StockList({ items }: { items: StockItem[] }) {
  const [opened, setOpened] = useState<Opened>();
  const close = () => setOpened(undefined);
  const canChange = useAccess()('stock', 'write');

  return (
    <>
      {canChange && (
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-11"
            disabled={items.every((item) => item.retired)}
            onClick={() => setOpened({ form: 'purchase' })}
          >
            Terima barang
          </Button>
          <Button
            variant="outline"
            className="h-11"
            onClick={() => setOpened({ form: 'new-material' })}
          >
            Tambah bahan
          </Button>
        </div>
      )}
      {GROUPS.map(({ kind, title, empty }) => {
        // Items in use first. The API sorts by name.
        const ofKind = items
          .filter((item) => item.kind === kind)
          .toSorted((a, b) => Number(a.retired) - Number(b.retired));
        return (
          <section key={kind} aria-label={title}>
            <h2 className="mb-1 font-bold">{title}</h2>
            {ofKind.length === 0 ? (
              <p className="text-muted-foreground">{empty}</p>
            ) : (
              <ul className="divide-y rounded-xl border">
                {ofKind.map((item) => (
                  <Item
                    key={item.id}
                    item={item}
                    canChange={canChange}
                    onOpen={setOpened}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {opened?.form === 'purchase' && (
        <PurchaseForm
          items={items.filter((item) => !item.retired)}
          onClose={close}
        />
      )}
      {opened?.form === 'new-material' && <ItemForm onClose={close} />}
      {opened?.form === 'edit' && (
        <ItemForm item={opened.item} onClose={close} />
      )}
      {opened?.form === 'start' && (
        <StartForm item={opened.item} onClose={close} />
      )}
      {opened?.form === 'adjust' && (
        <AdjustForm item={opened.item} onClose={close} />
      )}
      {opened?.form === 'history' && (
        <HistoryDialog item={opened.item} onClose={close} />
      )}
    </>
  );
}

function Item({
  item,
  canChange,
  onOpen,
}: {
  item: StockItem;
  canChange: boolean;
  onOpen: (opened: Opened) => void;
}) {
  const { name } = item;
  return (
    <li className="flex flex-col gap-2 p-3 md:flex-row md:items-center">
      <div className={cn('min-w-0 flex-1', item.retired && 'opacity-60')}>
        <p className="font-medium break-words">
          {name}{' '}
          {item.retired && (
            <Badge>
              {item.kind === 'goods' ? 'Tidak dijual' : 'Tidak dipakai'}
            </Badge>
          )}
        </p>
        <p className="text-sm text-muted-foreground">
          <StockQuantity item={item} />
          {item.lowStockLevel !== null &&
            ` · batas ${formatNumber(item.lowStockLevel)}`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canChange &&
          (item.started ? (
            <Button
              variant="outline"
              className="h-11"
              aria-label={`Sesuaikan ${name}`}
              onClick={() => onOpen({ form: 'adjust', item })}
            >
              Sesuaikan
            </Button>
          ) : (
            <Button
              className="h-11"
              aria-label={`Isi stok awal ${name}`}
              onClick={() => onOpen({ form: 'start', item })}
            >
              Isi stok awal
            </Button>
          ))}
        <Button
          variant="outline"
          className="h-11"
          aria-label={`Riwayat ${name}`}
          onClick={() => onOpen({ form: 'history', item })}
        >
          Riwayat
        </Button>
        {canChange && (
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Ubah ${name}`}
            onClick={() => onOpen({ form: 'edit', item })}
          >
            Ubah
          </Button>
        )}
      </div>
    </li>
  );
}

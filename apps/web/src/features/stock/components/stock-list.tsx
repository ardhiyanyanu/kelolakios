import { isLow, type StockItem } from '@kelolakios/shared';
import { FileIcon, PackageIcon } from 'lucide-react';
import { useState } from 'react';
import { ListRow, RowList } from '@/components/list-row';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { SummaryCard, SummaryCards } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { formatNumber } from '@/lib/format';
import type { Tone } from '@/lib/tone';
import { AdjustForm } from './adjust-form';
import { ItemForm } from './item-form';
import { PurchaseForm } from './purchase-form';
import { StartForm } from './start-form';
import { StockHistory } from './stock-history';

type Opened =
  | { form: 'purchase' | 'new-material' }
  | { form: 'start' | 'adjust' | 'edit'; item: StockItem };

const GROUPS = [
  {
    kind: 'goods',
    title: 'Barang',
    icon: PackageIcon,
    empty: 'Belum ada barang. Tambahkan di menu Harga.',
  },
  {
    kind: 'material',
    title: 'Bahan',
    icon: FileIcon,
    empty: 'Belum ada bahan, misalnya kertas A4.',
  },
] as const;

export function StockList({ items }: { items: StockItem[] }) {
  const [opened, setOpened] = useState<Opened>();
  const close = () => setOpened(undefined);
  const canChange = useAccess()('stock', 'write');

  const [openId, setOpenId] = useState<string>();
  const open = items.find((item) => item.id === openId);
  const inUse = items.filter((item) => !item.retired);

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.name,
          content: (
            <ItemDetails item={open} canChange={canChange} onOpen={setOpened} />
          ),
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {canChange && (
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-11"
            disabled={inUse.length === 0}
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
      {items.length > 0 && (
        <SummaryCards>
          <SummaryCard label="Barang dan bahan" tone="blue">
            {formatNumber(inUse.length)}
          </SummaryCard>
          <SummaryCard label="Menipis" tone="orange">
            {formatNumber(inUse.filter(isLow).length)}
          </SummaryCard>
          <SummaryCard label="Belum diisi" tone="gray">
            {formatNumber(inUse.filter((item) => !item.started).length)}
          </SummaryCard>
        </SummaryCards>
      )}
      {GROUPS.map(({ kind, title, icon, empty }) => {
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
              <RowList>
                {ofKind.map((item) => (
                  <ListRow
                    key={item.id}
                    icon={icon}
                    tone={toneOf(item)}
                    title={item.name}
                    detail={
                      item.lowStockLevel !== null &&
                      `Batas menipis ${formatNumber(item.lowStockLevel)}`
                    }
                    status={statusOf(item)}
                    value={item.started ? formatNumber(item.quantity) : '–'}
                    valueDetail={item.unit}
                    chosen={item.id === openId}
                    onOpen={() => setOpenId(item.id)}
                  />
                ))}
              </RowList>
            )}
          </section>
        );
      })}
      {opened?.form === 'purchase' && (
        <PurchaseForm
          items={inUse}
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
    </SplitView>
  );
}

function toneOf(item: StockItem): Tone {
  if (item.retired || !item.started) return 'gray';
  return isLow(item) ? 'orange' : 'blue';
}

function statusOf(item: StockItem) {
  if (item.retired) {
    return (
      <StatusLabel tone="gray">
        {item.kind === 'goods' ? 'Tidak dijual' : 'Tidak dipakai'}
      </StatusLabel>
    );
  }
  if (!item.started) {
    return <StatusLabel tone="gray">Stok awal belum diisi</StatusLabel>;
  }
  return isLow(item) && <StatusLabel tone="orange">Stok menipis</StatusLabel>;
}

function ItemDetails({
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
    <>
      <p className="flex flex-wrap items-center gap-2">
        <strong className="text-2xl tabular-nums">
          {item.started ? formatNumber(item.quantity) : '–'} {item.unit}
        </strong>
        {statusOf(item)}
      </p>
      {canChange && (
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-11"
            aria-label={`${item.started ? 'Sesuaikan' : 'Isi stok awal'} ${name}`}
            onClick={() =>
              onOpen({ form: item.started ? 'adjust' : 'start', item })
            }
          >
            {item.started ? 'Sesuaikan' : 'Isi stok awal'}
          </Button>
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Ubah ${name}`}
            onClick={() => onOpen({ form: 'edit', item })}
          >
            Ubah
          </Button>
        </div>
      )}
      <StockHistory item={item} />
    </>
  );
}

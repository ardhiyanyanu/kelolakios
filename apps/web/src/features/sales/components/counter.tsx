import {
  type CashSession,
  type CurrentCashSession,
  type PriceList,
  shopDay,
  shopToday,
} from '@kelolakios/shared';
import { type CSSProperties, useRef, useState } from 'react';
import { ColumnDivider } from '@/components/column-divider';
import { Notice } from '@/components/notice';
import { TabBar } from '@/components/tab-bar';
import { Button } from '@/components/ui/button';
import { CashEntries, CloseSession } from '@/features/cash-session';
import { useStock } from '@/features/stock';
import { formatRupiah } from '@/lib/format';
import { useStoredState } from '@/lib/use-stored-state';
import { cn } from '@/lib/utils';
import { sellableItems, shortages, usedCategories } from '../hooks/order';
import { useOrder } from '../hooks/use-order';
import { ItemChooser } from './item-chooser';
import { OrderPanel } from './order-panel';
import { ReceiptDialog } from './receipt-dialog';
import { SalesList } from './sales-list';

// Widths in pixels. The grid columns below repeat the two minimums.
const ORDER_WIDTH = 352;
const MIN_ORDER_WIDTH = 288;
const MIN_ITEMS_WIDTH = 248;

const isWidth = (value: unknown): value is number =>
  typeof value === 'number' && value >= MIN_ORDER_WIDTH;

const TABS = [
  { id: 'sell', label: 'Kasir' },
  { id: 'sales', label: 'Daftar Transaksi' },
  { id: 'entries', label: 'Kas masuk/keluar' },
  { id: 'close', label: 'Tutup sesi' },
] as const;

interface Props {
  priceList: PriceList;
  session: CashSession;
  entries: CurrentCashSession['entries'];
  onClosed: (session: CashSession) => void;
}

/**
 * Everything that is done while a Cash Session is open. The order is beside the
 * items on a PC, and opens over them on a phone. It stays when the tab changes.
 */
export function Counter({ priceList, session, entries, onClosed }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('sell');
  const isSelling = tab === 'sell';
  const items = sellableItems(priceList);
  const order = useOrder(items);
  // Selling goes on when the stock cannot be loaded.
  const stock = useStock().data ?? [];
  const [orderIsOpen, setOrderIsOpen] = useState(false);
  const [orderWidth, setOrderWidth] = useStoredState(
    'counter-order-width',
    ORDER_WIDTH,
    isWidth,
  );
  const searchRef = useRef<HTMLInputElement>(null);

  function startNextSale() {
    order.clear();
    setOrderIsOpen(false);
    // After the dialog has given the focus back.
    setTimeout(() => searchRef.current?.focus());
  }

  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">Kasir</h1>
      <TabBar
        label="Bagian kasir"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />
      <div
        style={{ '--order-width': `${orderWidth}px` } as CSSProperties}
        className={cn(
          'grid items-start pb-20 md:pb-0',
          isSelling &&
            'md:grid-cols-[minmax(0,1fr)_24px_clamp(288px,var(--order-width),calc(100%-272px))]',
        )}
      >
        <div className="flex min-w-0 flex-col gap-3">
          {shopDay(session.openedAt) !== shopToday() && (
            <Notice role="alert">
              Sesi ini dibuka pada hari sebelumnya. Tutup dulu, lalu mulai sesi
              baru untuk hari ini.
            </Notice>
          )}
          {/* Hidden, not removed, so that a half-chosen item stays. */}
          <div hidden={!isSelling}>
            <ItemChooser
              categories={usedCategories(priceList.categories, items)}
              items={items}
              searchRef={searchRef}
              onAdd={order.add}
            />
          </div>
          {tab === 'sales' && <SalesList />}
          {tab === 'entries' && <CashEntries entries={entries} />}
          {tab === 'close' && (
            <>
              {order.lines.length > 0 && (
                <Notice role="alert" className="max-w-md">
                  Masih ada pesanan yang belum dibayar. Pesanan itu hilang kalau
                  sesi ditutup.
                </Notice>
              )}
              <CloseSession
                key={session.id}
                session={session}
                onClosed={onClosed}
              />
            </>
          )}
        </div>

        {isSelling && (
          <>
            <ColumnDivider
              label="Lebar kolom pesanan"
              width={orderWidth}
              min={MIN_ORDER_WIDTH}
              minLeft={MIN_ITEMS_WIDTH}
              onResize={setOrderWidth}
              onReset={() => setOrderWidth(ORDER_WIDTH)}
              className="hidden md:sticky md:top-2 md:flex md:h-[calc(100svh-8.5rem)]"
            />

            <section
              aria-label="Pesanan"
              className={cn(
                'bg-background max-md:fixed max-md:inset-0 max-md:z-40 max-md:overflow-y-auto max-md:p-4',
                // As high as the screen below the tabs: the lines scroll, and Bayar stays in view.
                'md:sticky md:top-2 md:flex md:h-[calc(100svh-8.5rem)] md:flex-col md:overflow-y-auto md:rounded-xl md:border md:p-3',
                !orderIsOpen && 'max-md:hidden',
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex-1 text-lg font-bold">Pesanan</h2>
                {order.lines.length > 0 && (
                  <Button
                    variant="ghost"
                    className="h-11"
                    aria-label="Kosongkan pesanan"
                    disabled={order.isPaying}
                    onClick={order.clear}
                  >
                    Kosongkan
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="h-11 md:hidden"
                  onClick={() => setOrderIsOpen(false)}
                >
                  Tutup
                </Button>
              </div>
              <OrderPanel
                order={order}
                // The stock of a saved Sale is already taken off.
                short={order.saved ? [] : shortages(order.lines, stock)}
              />
            </section>
          </>
        )}

        {isSelling && !orderIsOpen && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background p-2 md:hidden">
            <Button
              className="h-13 w-full text-base"
              onClick={() => setOrderIsOpen(true)}
            >
              Lihat pesanan ({order.lines.length}) · {formatRupiah(order.total)}
            </Button>
          </div>
        )}

        {order.saved && (
          <ReceiptDialog
            sale={order.saved}
            closeLabel="Transaksi baru"
            onClose={startNextSale}
          />
        )}
      </div>
    </div>
  );
}

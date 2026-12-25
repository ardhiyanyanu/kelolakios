import type { StockItem } from '@kelolakios/shared';
import { Trash2Icon } from 'lucide-react';
import {
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Modal } from '@/components/modal';
import { Notice } from '@/components/notice';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { describeOptions } from '@/features/price-list';
import { formatNumber, formatRupiah } from '@/lib/format';
import type { PricedLine } from '../hooks/order';
import type { Order } from '../hooks/use-order';
import { ItemOptions } from './item-options';

const NOTES = [20_000, 50_000, 100_000];

/** The lines, the totals and the payment. */
export function OrderPanel({
  order,
  short,
}: {
  order: Order;
  /** What there is too little of. It is a warning: the Sale can be made. */
  short: StockItem[];
}) {
  const [editing, setEditing] = useState<string>();
  const edited = order.lines.find((line) => line.key === editing);

  // A new line is the last one, which may be out of view.
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.scrollTo?.({ top: list.current.scrollHeight });
  }, [order.lines.length]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    order.pay();
  }

  return (
    <>
      <form
        onSubmit={submit}
        className="flex flex-col gap-3 md:min-h-0 md:flex-1 md:gap-2"
      >
      {order.lines.length === 0 ? (
        <p className="text-muted-foreground md:flex-1">
          Belum ada barang atau layanan.
        </p>
      ) : (
        <ul
          ref={list}
          className="@container divide-y border-b md:min-h-24 md:flex-1 md:overflow-y-auto">
          {order.lines.map((line) => (
            <Line
              key={line.key}
              line={line}
              order={order}
              onEdit={() => setEditing(line.key)}
            />
          ))}
        </ul>
      )}

      <Row label="Subtotal">{formatRupiah(order.subtotal)}</Row>
      <label className="flex items-center justify-between gap-2">
        Diskon (Rp)
        <NumberInput
          className="w-32"
          placeholder="0"
          value={order.discount}
          onValueChange={(discount) => order.setPayment({ discount })}
        />
      </label>
      {(order.discount ?? 0) > 0 && (
        <Input
          className="h-11"
          aria-label="Alasan diskon"
          placeholder="Alasan diskon (boleh kosong)"
          maxLength={200}
          value={order.discountReason}
          onChange={(event) =>
            order.setPayment({ discountReason: event.currentTarget.value })
          }
        />
      )}
      {!order.discountIsValid && (
        <ErrorText error="Diskon tidak boleh negatif atau melebihi subtotal." />
      )}
      <p className="flex items-baseline justify-between font-bold">
        TOTAL
        <span className="text-3xl" data-testid="total">
          {formatRupiah(order.total)}
        </span>
      </p>

      <label className="flex items-center justify-between gap-2">
        Tunai (Rp)
        <NumberInput
          className="w-40"
          placeholder="0"
          value={order.cashReceived}
          onValueChange={(cashReceived) => order.setPayment({ cashReceived })}
        />
      </label>
      <div className="grid grid-cols-4 gap-1">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-1 text-xs"
          onClick={() =>
            order.setPayment({ cashReceived: Math.max(order.total, 0) })
          }
        >
          Uang pas
        </Button>
        {NOTES.map((note) => (
          <Button
            key={note}
            type="button"
            variant="outline"
            className="h-11 px-1 text-xs"
            onClick={() => order.setPayment({ cashReceived: note })}
          >
            {formatRupiah(note)}
          </Button>
        ))}
      </div>
      <Row label={order.change < 0 ? 'Kurang' : 'Kembali'}>
        <strong className="text-lg">
          {formatRupiah(Math.abs(order.change))}
        </strong>
      </Row>

      {short.length > 0 && (
        <Notice role="status" className="p-2 text-xs">
          Stok tidak cukup:{' '}
          {short
            .map((item) => `${item.name} (sisa ${formatNumber(item.quantity)})`)
            .join(', ')}
          . Transaksi tetap bisa disimpan.
        </Notice>
      )}
      <ErrorText error={order.error} />
      <Button
        type="submit"
        className="h-13 text-base"
        disabled={!order.canPay}
      >
        {order.isPaying ? 'Menyimpan…' : 'Bayar & Cetak'}
      </Button>
      </form>

      {edited?.sold && (
        <Modal
          title={edited.sold.item.name}
          onClose={() => setEditing(undefined)}
        >
          <ItemOptions
            item={edited.sold.item}
            initial={edited.line}
            action="Simpan"
            onSubmit={(line) => {
              order.changeLine(edited.key, line);
              setEditing(undefined);
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="mt-2 h-11 w-full text-destructive"
            onClick={() => {
              order.remove(edited.key);
              setEditing(undefined);
            }}
          >
            Hapus dari pesanan
          </Button>
        </Modal>
      )}
    </>
  );
}

function Line({
  line: { key, line, sold },
  order,
  onEdit,
}: {
  line: PricedLine;
  order: Order;
  onEdit: () => void;
}) {
  const name = sold?.item.name ?? 'Tidak dijual lagi';
  const options = sold?.variant ? describeOptions(sold.variant) : '';
  // The last one, or an item that is no longer sold: less is none.
  const removes = line.quantity <= 1 || !sold;
  const setQuantity = (quantity: number) =>
    order.changeLine(key, { ...line, quantity });

  return (
    // One row, or two when the order is narrow.
    <li className="flex flex-wrap items-center gap-x-2 py-1 @xs:flex-nowrap">
      <button
        type="button"
        className="min-h-11 min-w-0 grow basis-full rounded-lg text-left leading-tight hover:bg-muted @xs:basis-0"
        aria-label={`Ubah ${name}`}
        disabled={!sold}
        onClick={onEdit}
      >
        <span className="block font-medium break-words">{name}</span>
        {options && (
          <span className="block text-xs text-muted-foreground">{options}</span>
        )}
      </button>
      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label={`${removes ? 'Hapus' : 'Kurangi'} ${name}`}
          onClick={() =>
            removes ? order.remove(key) : setQuantity(line.quantity - 1)
          }
        >
          {removes ? <Trash2Icon /> : '−'}
        </Button>
        <span className="min-w-9 px-1 text-center tabular-nums">
          {formatNumber(line.quantity)}
        </span>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          aria-label={`Tambah ${name}`}
          disabled={line.quantity >= 100_000}
          onClick={() => setQuantity(line.quantity + 1)}
        >
          +
        </Button>
      </div>
      {sold && (
        <p className="ml-auto min-w-18 shrink-0 text-right leading-tight tabular-nums">
          <strong className="block">{formatRupiah(sold.price.total)}</strong>
          <span className="text-xs text-muted-foreground">
            @{formatRupiah(sold.price.unitPrice)}
          </span>
        </p>
      )}
    </li>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <p className="flex items-baseline justify-between gap-2">
      <span>{label}</span>
      <span className="tabular-nums">{children}</span>
    </p>
  );
}

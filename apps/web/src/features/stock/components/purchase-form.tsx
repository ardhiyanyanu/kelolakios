import { createPurchaseSchema, type StockItem } from '@kelolakios/shared';
import { Trash2Icon } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Select } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/format';
import { useReceivePurchase } from '../hooks/use-stock';

const PAID_FROM = [
  { value: true, label: 'Laci kasir' },
  { value: false, label: 'Bukan dari laci' },
];

const emptyLine = () => ({
  key: crypto.randomUUID(),
  itemId: '',
  quantity: null as number | null,
  amount: null as number | null,
});

/** Stock that was bought: raises the quantities and records an Expense. */
export function PurchaseForm({
  items,
  onClose,
}: {
  items: StockItem[];
  onClose: () => void;
}) {
  // Made once, so that a double click makes one purchase.
  const [id] = useState(() => crypto.randomUUID());
  const [lines, setLines] = useState(() => [emptyLine()]);
  const [note, setNote] = useState('');
  const [fromDrawer, setFromDrawer] = useState<boolean>();
  const [invalid, setInvalid] = useState<string>();
  const receive = useReceivePurchase();

  const changeLine = (at: number, part: Partial<(typeof lines)[number]>) =>
    setLines(lines.with(at, { ...lines[at]!, ...part }));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (lines.some((line) => line.itemId === '')) {
      setInvalid('Pilih barang atau bahan di setiap baris.');
      return;
    }
    if (fromDrawer === undefined) {
      setInvalid('Pilih uangnya dari mana.');
      return;
    }
    const parsed = createPurchaseSchema.safeParse({
      id,
      lines: lines.map(({ itemId, quantity, amount }) => ({
        itemId,
        quantity: quantity ?? 0,
        amount: amount ?? 0,
      })),
      note,
      fromDrawer,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) receive.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal title="Terima barang" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2">
          {lines.map((line, at) => {
            const unit = items.find((item) => item.id === line.itemId)?.unit;
            return (
              // The amount is for the whole line, not for one sheet.
              <li
                key={line.key}
                className="grid grid-cols-[6rem_3rem_minmax(0,1fr)_2.75rem] items-center gap-2 border-b pb-3"
              >
                <Select
                  aria-label={`Barang atau bahan, baris ${at + 1}`}
                  className="col-span-4"
                  value={line.itemId}
                  onChange={(event) =>
                    changeLine(at, { itemId: event.currentTarget.value })
                  }
                >
                  <option value="">Pilih…</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
                <NumberInput
                  aria-label={`Jumlah, baris ${at + 1}`}
                  placeholder="Jumlah"
                  value={line.quantity}
                  onValueChange={(quantity) => changeLine(at, { quantity })}
                />
                <span className="truncate text-sm">{unit}</span>
                <NumberInput
                  aria-label={`Dibayar (Rp), baris ${at + 1}`}
                  placeholder="Dibayar (Rp)"
                  value={line.amount}
                  onValueChange={(amount) => changeLine(at, { amount })}
                />
                {lines.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="size-11"
                    aria-label={`Hapus baris ${at + 1}`}
                    onClick={() => setLines(lines.toSpliced(at, 1))}
                  >
                    <Trash2Icon />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          onClick={() => setLines([...lines, emptyLine()])}
        >
          Tambah baris
        </Button>
        <p className="flex items-baseline justify-between font-medium">
          Total yang dibayar
          <strong className="text-xl tabular-nums">
            {formatRupiah(
              lines.reduce((sum, { amount }) => sum + (amount ?? 0), 0),
            )}
          </strong>
        </p>
        <ChoiceGroup
          label="Dibayar dari"
          options={PAID_FROM}
          value={fromDrawer}
          onChange={setFromDrawer}
        />
        <Field label="Keterangan (boleh kosong)">
          <Input
            className="h-11"
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
          />
        </Field>
        <p className="text-sm text-muted-foreground">
          Pembelian ini juga dicatat sebagai pengeluaran di menu Biaya.
        </p>
        <ErrorText error={invalid ?? receive.error} />
        <Button type="submit" className="h-11" disabled={receive.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

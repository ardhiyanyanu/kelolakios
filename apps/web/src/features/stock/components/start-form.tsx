import { type StockItem, startStockSchema } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useStartStock } from '../hooks/use-stock';

export function StartForm({
  item,
  onClose,
}: {
  item: StockItem;
  onClose: () => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [quantity, setQuantity] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();
  const start = useStartStock();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = startStockSchema.safeParse({ id, quantity });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      start.mutate(
        { itemId: item.id, ...parsed.data },
        { onSuccess: onClose },
      );
    }
  }

  return (
    <Modal title={`Stok awal ${item.name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Hitung yang ada di toko sekarang. Stok awal hanya diisi sekali;
          sesudah itu pakai penyesuaian.
        </p>
        <Field label={`Jumlah sekarang (${item.unit})`}>
          <NumberInput value={quantity} onValueChange={setQuantity} />
        </Field>
        <ErrorText error={invalid ?? start.error} />
        <Button type="submit" className="h-11" disabled={start.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

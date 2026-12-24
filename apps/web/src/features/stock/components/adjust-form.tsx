import { adjustStockSchema, type StockItem } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatNumber } from '@/lib/format';
import { useAdjustStock } from '../hooks/use-stock';

const DIRECTIONS = [
  { value: 'less', label: 'Kurangi' },
  { value: 'more', label: 'Tambah' },
] as const;

/** Corrects the stock, for example after a count or for spoiled paper. */
export function AdjustForm({
  item,
  onClose,
}: {
  item: StockItem;
  onClose: () => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [direction, setDirection] = useState<'less' | 'more'>('less');
  const [quantity, setQuantity] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const adjust = useAdjustStock();
  const change = (quantity ?? 0) * (direction === 'less' ? -1 : 1);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (quantity !== null && quantity < 0) {
      setInvalid('Jumlah tidak boleh negatif.');
      return;
    }
    const parsed = adjustStockSchema.safeParse({
      id,
      // Not -0, which is not the same as 0 to the schema.
      change: change || 0,
      reason,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      adjust.mutate(
        { itemId: item.id, ...parsed.data },
        { onSuccess: onClose },
      );
    }
  }

  return (
    <Modal title={`Sesuaikan ${item.name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ChoiceGroup
          label="Stok"
          options={DIRECTIONS}
          value={direction}
          onChange={setDirection}
        />
        <Field label={`Jumlah (${item.unit})`}>
          <NumberInput value={quantity} onValueChange={setQuantity} />
        </Field>
        <p>
          Stok {formatNumber(item.quantity)} menjadi{' '}
          <strong>{formatNumber(item.quantity + change)}</strong>
        </p>
        <Field label="Alasan" hint="Misalnya: kertas rusak, atau dipakai untuk desain.">
          <Input
            className="h-11"
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
          />
        </Field>
        <ErrorText error={invalid ?? adjust.error} />
        <Button type="submit" className="h-11" disabled={adjust.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

import {
  confirmWasteSchema,
  type Machine,
  type MeterReading,
  suggestWastedSheets,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useStock } from '@/features/stock';
import { formatNumber } from '@/lib/format';
import { useConfirmWaste } from '../hooks/use-machines';

/** Confirms how many sheets were wasted. Only then the stock changes. */
export function WasteForm({
  machine,
  reading,
  use,
  onClose,
}: {
  machine: Machine;
  reading: MeterReading;
  use: NonNullable<MeterReading['use']>;
  onClose: () => void;
}) {
  // Made once, so that a double click takes the sheets once.
  const [id] = useState(() => crypto.randomUUID());
  const [sheets, setSheets] = useState<number | null>(
    reading.wastedSheets ?? suggestWastedSheets(use),
  );
  const [invalid, setInvalid] = useState<string>();
  const confirm = useConfirmWaste();
  const material = useStock().data?.find(
    (item) => item.id === machine.materialId,
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = confirmWasteSchema.safeParse({
      id,
      sheets: sheets ?? undefined,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      confirm.mutate(
        { machineId: machine.id, readingId: reading.id, ...parsed.data },
        { onSuccess: onClose },
      );
    }
  }

  return (
    <Modal title="Kertas terbuang" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p>
          {formatNumber(use.waste)} klik tidak terjual dan tidak dipakai untuk
          desain. Hitung satu lembar untuk setiap klik, lalu ubah kalau ada yang
          bolak-balik.
        </p>
        <Field label={`Lembar terbuang (${material?.name ?? 'bahan'})`}>
          <NumberInput value={sheets} onValueChange={setSheets} />
        </Field>
        <p className="text-muted-foreground">
          Jumlah ini dikurangi dari stok.
          {reading.wastedSheets !== null &&
            ' Jumlah yang lama dikembalikan dulu.'}
        </p>
        <ErrorText error={invalid ?? confirm.error} />
        <Button type="submit" className="h-11" disabled={confirm.isPending}>
          Kurangi stok
        </Button>
      </form>
    </Modal>
  );
}

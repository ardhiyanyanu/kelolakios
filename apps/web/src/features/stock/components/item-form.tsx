import {
  createMaterialSchema,
  saveLowLevelSchema,
  type StockItem,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSaveItem } from '../hooks/use-stock';

/** Without `item`, adds a Material. */
export function ItemForm({
  item,
  onClose,
}: {
  item?: StockItem;
  onClose: () => void;
}) {
  // Made once, so that sending the form again does not add a second Material.
  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState(item?.unit ?? 'lembar');
  const [retired, setRetired] = useState(item?.retired ?? false);
  const [lowStockLevel, setLowStockLevel] = useState(
    item?.lowStockLevel ?? null,
  );
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveItem();
  const isMaterial = item?.kind !== 'goods';

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const material = isMaterial
      ? createMaterialSchema.safeParse({ id, name, unit, retired })
      : null;
    const level = saveLowLevelSchema.safeParse({ lowStockLevel });
    const error = material?.error ?? level.error;
    setInvalid(error?.issues[0]?.message);
    if (error) return;
    save.mutate(
      { id, isNew: !item, material: material?.data ?? null, lowStockLevel },
      { onSuccess: onClose },
    );
  }

  return (
    <Modal title={item ? `Ubah ${item.name}` : 'Tambah bahan'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {isMaterial ? (
          <>
            <Field label="Nama">
              <Input
                className="h-11"
                value={name}
                onChange={(event) => setName(event.currentTarget.value)}
              />
            </Field>
            <Field label="Satuan" hint="Yang dihitung, misalnya lembar.">
              <Input
                className="h-11"
                value={unit}
                onChange={(event) => setUnit(event.currentTarget.value)}
              />
            </Field>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Nama dan harga barang diubah di menu Harga.
          </p>
        )}
        <Field
          label="Batas stok menipis (boleh kosong)"
          hint="Peringatan muncul saat stok mencapai angka ini."
        >
          <NumberInput value={lowStockLevel} onValueChange={setLowStockLevel} />
        </Field>
        {item && isMaterial && (
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={retired}
              onChange={(event) => setRetired(event.currentTarget.checked)}
            />
            Tidak dipakai lagi
          </label>
        )}
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

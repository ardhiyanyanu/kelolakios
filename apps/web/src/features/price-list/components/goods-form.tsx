import { type Category, createGoodsSchema, type Goods } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSaveGoods } from '../hooks/use-price-list';
import { CategorySelect } from './category-select';

/** Without `goods`, adds a new item. */
export function GoodsForm({
  goods,
  categories,
  onClose,
}: {
  goods?: Goods;
  categories: Category[];
  onClose: () => void;
}) {
  // Made once, so that sending the form again does not add a second item.
  const [id] = useState(() => goods?.id ?? crypto.randomUUID());
  const [name, setName] = useState(goods?.name ?? '');
  const [price, setPrice] = useState<number | null>(goods?.price ?? null);
  const [categoryId, setCategoryId] = useState(goods?.categoryId ?? null);
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveGoods(!goods);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createGoodsSchema.safeParse({
      id,
      name,
      price: price ?? 0,
      retired: goods?.retired ?? false,
      categoryId,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal title={goods ? 'Ubah Barang' : 'Tambah Barang'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nama">
          <Input
            className="h-11"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </Field>
        <Field label="Harga jual (Rp)">
          <NumberInput value={price} onValueChange={setPrice} />
        </Field>
        <CategorySelect
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
        />
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

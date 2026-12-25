import type { Goods } from '@kelolakios/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import { useAccess } from '@/lib/access';
import { useSaveGoods } from '../hooks/use-price-list';
import { GoodsForm } from './goods-form';
import { PriceListItem } from './price-list-item';

export function GoodsList({ goods }: { goods: Goods[] }) {
  const [editing, setEditing] = useState<Goods | 'new'>();
  const save = useSaveGoods(false);
  const canChange = useAccess()('price-list', 'write');

  return (
    <>
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setEditing('new')}>
          Tambah barang
        </Button>
      )}
      {goods.length === 0 && (
        <p className="text-muted-foreground">Belum ada barang.</p>
      )}
      <ul className="divide-y rounded-xl border empty:hidden">
        {goods.map((item) => (
          <PriceListItem
            key={item.id}
            name={item.name}
            retired={item.retired}
            canChange={canChange}
            busy={save.isPending}
            error={save.variables?.id === item.id ? save.error : null}
            onEdit={() => setEditing(item)}
            onRetire={(retired) => save.mutate({ ...item, retired })}
          >
            {formatRupiah(item.price)}
          </PriceListItem>
        ))}
      </ul>
      {editing && (
        <GoodsForm
          goods={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

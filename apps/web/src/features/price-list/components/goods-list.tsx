import type { Category, Goods } from '@kelolakios/shared';
import { useState } from 'react';
import { Detail, Details } from '@/components/details';
import { ListRow, RowList } from '@/components/list-row';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { formatRupiah } from '@/lib/format';
import { useSaveGoods } from '../hooks/use-price-list';
import { categoryMark, NO_CATEGORY } from './category-mark';
import { GoodsForm } from './goods-form';
import { ItemActions } from './item-actions';

export function GoodsList({
  goods,
  categories,
}: {
  goods: Goods[];
  categories: Category[];
}) {
  const [openId, setOpenId] = useState<string>();
  const [editing, setEditing] = useState<Goods | 'new'>();
  const save = useSaveGoods(false);
  const canChange = useAccess()('price-list', 'write');
  const open = goods.find((item) => item.id === openId);
  const categoryOf = (item: Goods) =>
    categories.find((c) => c.id === item.categoryId && !c.retired) ?? null;

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.name,
          content: (
            <>
              <Details>
                <Detail label="Harga jual">
                  <strong>{formatRupiah(open.price)}</strong>
                </Detail>
                <Detail label="Kategori">
                  {categoryOf(open)?.name ?? NO_CATEGORY}
                </Detail>
              </Details>
              <ItemActions
                name={open.name}
                retired={open.retired}
                busy={save.isPending}
                error={save.variables?.id === open.id ? save.error : null}
                onEdit={() => setEditing(open)}
                onRetire={(retired) => save.mutate({ ...open, retired })}
              />
            </>
          ),
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setEditing('new')}>
          Tambah barang
        </Button>
      )}
      {goods.length === 0 && (
        <p className="text-muted-foreground">Belum ada barang.</p>
      )}
      <RowList>
        {goods.map((item) => (
          <ListRow
            key={item.id}
            {...categoryMark(categoryOf(item))}
            title={item.name}
            detail={categoryOf(item)?.name ?? NO_CATEGORY}
            status={
              item.retired && (
                <StatusLabel tone="gray">Tidak dijual</StatusLabel>
              )
            }
            value={formatRupiah(item.price)}
            chosen={item.id === openId}
            onOpen={() => setOpenId(item.id)}
          />
        ))}
      </RowList>
      {editing && (
        <GoodsForm
          goods={editing === 'new' ? undefined : editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
        />
      )}
    </SplitView>
  );
}

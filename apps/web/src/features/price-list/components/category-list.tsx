import type { Category, PriceList } from '@kelolakios/shared';
import { useState } from 'react';
import { ListRow, RowList } from '@/components/list-row';
import { ErrorText } from '@/components/query-content';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { formatNumber } from '@/lib/format';
import { useSaveCategory } from '../hooks/use-price-list';
import { CategoryForm } from './category-form';
import { categoryMark, NO_CATEGORY } from './category-mark';

export function CategoryList({ priceList }: { priceList: PriceList }) {
  const [editing, setEditing] = useState<Category | 'new'>();
  const retire = useSaveCategory(false);
  const canChange = useAccess()('price-list', 'write');
  const itemsIn = ({ id }: Category) =>
    [...priceList.services, ...priceList.goods].filter(
      (item) => !item.retired && item.categoryId === id,
    ).length;

  return (
    <>
      <p className="text-muted-foreground">
        Kategori mengelompokkan layanan dan barang di Kasir. Yang tanpa kategori
        muncul sebagai {NO_CATEGORY}.
      </p>
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setEditing('new')}>
          Tambah kategori
        </Button>
      )}
      <ErrorText error={retire.error} />
      <RowList>
        {priceList.categories.map((category) => {
          const { name, retired } = category;
          return (
            <ListRow
              key={category.id}
              {...categoryMark(retired ? null : category)}
              title={name}
              detail={`${formatNumber(itemsIn(category))} layanan dan barang`}
              status={
                retired && <StatusLabel tone="gray">Tidak dipakai</StatusLabel>
              }
              faded={retired}
              actions={
                canChange && (
                  <>
                    <Button
                      variant="outline"
                      className="h-11"
                      aria-label={`Ubah ${name}`}
                      onClick={() => setEditing(category)}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11"
                      disabled={retire.isPending}
                      aria-label={`${retired ? 'Pakai lagi' : 'Berhenti pakai'} ${name}`}
                      onClick={() =>
                        retire.mutate({ ...category, retired: !retired })
                      }
                    >
                      {retired ? 'Pakai lagi' : 'Berhenti pakai'}
                    </Button>
                  </>
                )
              }
            />
          );
        })}
      </RowList>
      {editing && (
        <CategoryForm
          category={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

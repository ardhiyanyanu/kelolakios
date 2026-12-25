import {
  createExpenseCategorySchema,
  type ExpenseCategory,
} from '@kelolakios/shared';
import { PackageIcon, WalletIcon } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { ListRow, RowList } from '@/components/list-row';
import { Modal } from '@/components/modal';
import { ErrorText, QueryContent } from '@/components/query-content';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCategories, useSaveCategory } from '../hooks/use-expenses';

export function CategoryList() {
  const [editing, setEditing] = useState<ExpenseCategory | 'new'>();
  const retire = useSaveCategory(false);

  return (
    <>
      <Button className="h-11 self-start" onClick={() => setEditing('new')}>
        Tambah kategori
      </Button>
      <ErrorText error={retire.error} />
      <QueryContent query={useCategories()}>
        {(categories) => (
          <RowList>
            {categories.map((category) => (
              <ListRow
                key={category.id}
                icon={category.forPurchases ? PackageIcon : WalletIcon}
                tone={category.forPurchases ? 'blue' : 'orange'}
                title={category.name}
                detail={
                  category.forPurchases &&
                  'Terisi dari Terima barang di menu Stok.'
                }
                status={
                  category.retired && (
                    <StatusLabel tone="gray">Tidak dipakai</StatusLabel>
                  )
                }
                faded={category.retired}
                actions={
                  <>
                    <Button
                      variant="outline"
                      className="h-11"
                      aria-label={`Ubah ${category.name}`}
                      onClick={() => setEditing(category)}
                    >
                      Ubah
                    </Button>
                    {!category.forPurchases && (
                      <Button
                        variant="outline"
                        className="h-11"
                        disabled={retire.isPending}
                        aria-label={`${category.retired ? 'Pakai lagi' : 'Berhenti pakai'} ${category.name}`}
                        onClick={() =>
                          retire.mutate({
                            ...category,
                            retired: !category.retired,
                          })
                        }
                      >
                        {category.retired ? 'Pakai lagi' : 'Berhenti pakai'}
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </RowList>
        )}
      </QueryContent>
      {editing && (
        <CategoryForm
          category={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

function CategoryForm({
  category,
  onClose,
}: {
  category?: ExpenseCategory;
  onClose: () => void;
}) {
  const [id] = useState(() => category?.id ?? crypto.randomUUID());
  const [name, setName] = useState(category?.name ?? '');
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveCategory(!category);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createExpenseCategorySchema.safeParse({
      id,
      name,
      retired: category?.retired ?? false,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal
      title={category ? 'Ubah kategori' : 'Tambah kategori'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nama">
          <Input
            className="h-11"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </Field>
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

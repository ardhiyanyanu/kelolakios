import {
  createCategorySchema,
  type ExpenseCategory,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Badge } from '@/components/badge';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { ErrorText, QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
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
          <ul className="divide-y rounded-xl border">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-wrap items-center gap-2 p-3"
              >
                <p
                  className={cn(
                    'min-w-0 flex-1 basis-40 break-words',
                    category.retired && 'opacity-60',
                  )}
                >
                  {category.name}{' '}
                  {category.retired && <Badge>Tidak dipakai</Badge>}
                  {category.forPurchases && (
                    <span className="block text-sm text-muted-foreground">
                      Terisi dari Terima barang di menu Stok.
                    </span>
                  )}
                </p>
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
                      retire.mutate({ ...category, retired: !category.retired })
                    }
                  >
                    {category.retired ? 'Pakai lagi' : 'Berhenti pakai'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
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
    const parsed = createCategorySchema.safeParse({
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

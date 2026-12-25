import {
  createExpenseSchema,
  type ExpenseCategory,
  shopToday,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Select } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMachines } from '@/features/machines';
import { useCreateExpense } from '../hooks/use-expenses';

const PAID_FROM = [
  { value: true, label: 'Laci kasir' },
  { value: false, label: 'Bukan dari laci' },
];

export function ExpenseForm({
  categories,
  onClose,
}: {
  categories: ExpenseCategory[];
  onClose: () => void;
}) {
  // The ID is made once, so that a double click makes one Expense.
  const [expense, setExpense] = useState(() => ({
    id: crypto.randomUUID(),
    categoryId: '',
    description: '',
    amount: null as number | null,
    day: shopToday(),
    fromDrawer: undefined as boolean | undefined,
    machineId: null as string | null,
  }));
  const [invalid, setInvalid] = useState<string>();
  const create = useCreateExpense();
  const machines = (useMachines().data ?? []).filter((m) => !m.retired);
  const change = (part: Partial<typeof expense>) =>
    setExpense({ ...expense, ...part });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (expense.fromDrawer === undefined) {
      setInvalid('Pilih uangnya dari mana.');
      return;
    }
    const parsed = createExpenseSchema.safeParse({
      ...expense,
      amount: expense.amount ?? 0,
      // Cash leaves the drawer now, not on another day.
      day: expense.fromDrawer ? shopToday() : expense.day,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) create.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal title="Catat pengeluaran" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Kategori"
          hint="Belanja stok dicatat lewat Terima barang di menu Stok."
        >
          <Select
            value={expense.categoryId}
            onChange={(event) =>
              change({ categoryId: event.currentTarget.value })
            }
          >
            <option value="">Pilih…</option>
            {categories
              .filter((category) => !category.retired && !category.forPurchases)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Keterangan">
          <Input
            className="h-11"
            placeholder="Misalnya: token listrik"
            value={expense.description}
            onChange={(event) =>
              change({ description: event.currentTarget.value })
            }
          />
        </Field>
        <Field label="Jumlah (Rp)">
          <NumberInput
            value={expense.amount}
            onValueChange={(amount) => change({ amount })}
          />
        </Field>
        {machines.length > 0 && (
          <Field
            label="Untuk mesin (boleh kosong)"
            hint="Misalnya toner, perbaikan atau cicilan mesin."
          >
            <Select
              value={expense.machineId ?? ''}
              onChange={(event) =>
                change({ machineId: event.currentTarget.value || null })
              }
            >
              <option value="">Tidak untuk satu mesin</option>
              {machines.map((machine) => (
                <option key={machine.id} value={machine.id}>
                  {machine.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <ChoiceGroup
          label="Dibayar dari"
          options={PAID_FROM}
          value={expense.fromDrawer}
          onChange={(fromDrawer) => change({ fromDrawer })}
        />
        {expense.fromDrawer === false && (
          <Field label="Tanggal dibayar">
            <Input
              type="date"
              className="h-11"
              value={expense.day}
              max={shopToday()}
              onChange={(event) => change({ day: event.currentTarget.value })}
            />
          </Field>
        )}
        <ErrorText error={invalid ?? create.error} />
        <Button type="submit" className="h-11" disabled={create.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

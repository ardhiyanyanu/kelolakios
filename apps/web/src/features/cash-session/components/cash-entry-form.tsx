import { createCashEntrySchema } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateCashEntry } from '../hooks/use-cash-session';

const emptyEntry = () => ({
  id: crypto.randomUUID(),
  kind: 'cash-in' as 'cash-in' | 'cash-out',
  amount: null as number | null,
  note: '',
});

/** Cash that is not a Sale or an Expense. */
export function CashEntryForm() {
  const [entry, setEntry] = useState(emptyEntry);
  const [invalid, setInvalid] = useState<string>();
  const create = useCreateCashEntry();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createCashEntrySchema.safeParse({
      ...entry,
      amount: entry.amount ?? 0,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      create.mutate(parsed.data, { onSuccess: () => setEntry(emptyEntry()) });
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <h2 className="font-bold">Kas masuk atau keluar</h2>
      <p className="text-sm text-muted-foreground">
        Untuk uang selain transaksi, misalnya menambah uang kembalian.
      </p>
      <div className="flex gap-2">
        <ChoiceButton
          chosen={entry.kind === 'cash-in'}
          onClick={() => setEntry({ ...entry, kind: 'cash-in' })}
        >
          Kas masuk
        </ChoiceButton>
        <ChoiceButton
          chosen={entry.kind === 'cash-out'}
          onClick={() => setEntry({ ...entry, kind: 'cash-out' })}
        >
          Kas keluar
        </ChoiceButton>
      </div>
      <Field label="Jumlah (Rp)">
        <NumberInput
          value={entry.amount}
          onValueChange={(amount) => setEntry({ ...entry, amount })}
        />
      </Field>
      <Field label="Keterangan (boleh kosong)">
        <Input
          className="h-11"
          value={entry.note}
          onChange={(event) =>
            setEntry({ ...entry, note: event.currentTarget.value })
          }
        />
      </Field>
      <ErrorText error={invalid ?? create.error} />
      <Button type="submit" className="h-11" disabled={create.isPending}>
        Simpan
      </Button>
    </form>
  );
}

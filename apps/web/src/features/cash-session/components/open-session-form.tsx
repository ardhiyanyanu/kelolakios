import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useOpenCashSession } from '../hooks/use-cash-session';

export function OpenSessionForm() {
  // Made once, so that a double click opens one session.
  const [id] = useState(() => crypto.randomUUID());
  const [openingCash, setOpeningCash] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();
  const open = useOpenCashSession();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (openingCash === null || openingCash < 0) {
      setInvalid('Isi jumlah kas awal.');
      return;
    }
    setInvalid(undefined);
    open.mutate({ id, openingCash });
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <h2 className="font-bold">Buka sesi kas</h2>
      <Field label="Kas awal di laci (Rp)">
        <NumberInput value={openingCash} onValueChange={setOpeningCash} />
      </Field>
      <ErrorText error={invalid ?? open.error} />
      <Button type="submit" className="h-11" disabled={open.isPending}>
        Mulai kasir
      </Button>
    </form>
  );
}

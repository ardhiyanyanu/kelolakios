import type { CashSession } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import { useCloseCashSession } from '../hooks/use-cash-session';
import { describeDifference } from './difference';

export function CloseSessionForm({
  session,
  onClosed,
}: {
  session: CashSession;
  onClosed: (session: CashSession) => void;
}) {
  const [countedCash, setCountedCash] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();
  const close = useCloseCashSession();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (countedCash === null || countedCash < 0) {
      setInvalid('Isi jumlah uang yang dihitung.');
      return;
    }
    setInvalid(undefined);
    // Not the `onSuccess` of `mutate`: closing removes this form, and then that
    // is never called. A failure is shown through `close.error`.
    close
      .mutateAsync({ id: session.id, countedCash })
      .then(onClosed, () => undefined);
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <h2 className="font-bold">Tutup sesi kas</h2>
      <Field label="Uang di laci setelah dihitung (Rp)">
        <NumberInput value={countedCash} onValueChange={setCountedCash} />
      </Field>
      <p>
        Kas seharusnya {formatRupiah(session.expectedCash)}
        {countedCash !== null && (
          <>
            {'. '}
            <strong>
              {describeDifference(countedCash - session.expectedCash)}
            </strong>
          </>
        )}
      </p>
      <p className="text-sm text-muted-foreground">
        Sesi yang sudah ditutup tidak bisa diubah.
      </p>
      <ErrorText error={invalid ?? close.error} />
      <Button type="submit" className="h-11" disabled={close.isPending}>
        Tutup sesi sekarang
      </Button>
    </form>
  );
}

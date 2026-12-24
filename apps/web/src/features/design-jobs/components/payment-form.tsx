import {
  calculateJobMoney,
  createJobPaymentSchema,
  type DesignJob,
  type JobPayment,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import { usePayJob } from '../hooks/use-design-jobs';

export function PaymentForm({
  job,
  onPaid,
}: {
  job: DesignJob;
  onPaid: (payment: JobPayment) => void;
}) {
  // Made once, so that a double click makes one Payment.
  const [id] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();
  const pay = usePayJob();
  const { paid, remaining, downPayment } = calculateJobMoney(job);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createJobPaymentSchema.safeParse({ id, amount: amount ?? 0 });
    const tooMuch = (amount ?? 0) > remaining;
    setInvalid(
      parsed.error?.issues[0]?.message ??
        (tooMuch
          ? `Pembayaran melebihi sisa ${formatRupiah(remaining)}.`
          : undefined),
    );
    if (!parsed.success || tooMuch) return;
    // Not the `onSuccess` of `mutate`: the new Payment removes this form, and
    // then that is never called. A failure is shown through `pay.error`.
    pay.mutateAsync({ jobId: job.id, ...parsed.data }).then(
      (saved) => {
        const payment = saved.payments.find((found) => found.id === id);
        if (payment) onPaid(payment);
      },
      () => undefined,
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-40">
          <Field label="Terima pembayaran (Rp)">
            <NumberInput value={amount} onValueChange={setAmount} />
          </Field>
        </div>
        {paid < downPayment && downPayment < job.price && (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => setAmount(downPayment - paid)}
          >
            Uang muka
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => setAmount(remaining)}
        >
          Lunas
        </Button>
        <Button type="submit" className="h-11" disabled={pay.isPending}>
          Bayar
        </Button>
      </div>
      <ErrorText error={invalid ?? pay.error} />
    </form>
  );
}

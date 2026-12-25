import {
  type Counter,
  countersOf,
  createReadingSchema,
  type Machine,
  type MeterReading,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';
import { useCreateReading } from '../hooks/use-machines';
import { COUNTER_LABELS } from './counter-labels';

/** Enters what the machine shows now. */
export function ReadingForm({
  machine,
  last,
}: {
  machine: Machine;
  /** The latest one that is not voided. */
  last: MeterReading | undefined;
}) {
  // Made once, so that a double click makes one reading.
  const [id] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState<Partial<Record<Counter, number | null>>>(
    {},
  );
  const [isReset, setIsReset] = useState(false);
  const [invalid, setInvalid] = useState<string>();
  const create = useCreateReading();
  const counters = countersOf(machine.counting);
  const lastValue = (counter: Counter) =>
    last?.values.find((v) => v.counter === counter)?.value;
  const isLower = counters.some(
    (counter) => (values[counter] ?? Infinity) < (lastValue(counter) ?? 0),
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createReadingSchema.safeParse({
      id,
      isReset: isReset && isLower,
      values: counters.map((counter) => ({
        counter,
        value: values[counter] ?? undefined,
      })),
    });
    const lower =
      isLower && !isReset
        ? 'Angkanya lebih kecil dari yang terakhir. Periksa lagi, atau tandai bahwa penghitungnya direset.'
        : undefined;
    setInvalid(parsed.error?.issues[0]?.message ?? lower);
    if (!parsed.success || lower) return;
    create.mutate({ machineId: machine.id, ...parsed.data });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        {counters.map((counter) => {
          const before = lastValue(counter);
          return (
            <Field
              key={counter}
              label={
                counter === 'total'
                  ? 'Angka penghitung'
                  : `Angka ${COUNTER_LABELS[counter].toLowerCase()}`
              }
              hint={
                before === undefined
                  ? undefined
                  : `Terakhir ${formatNumber(before)}`
              }
            >
              <NumberInput
                value={values[counter] ?? null}
                onValueChange={(value) =>
                  setValues({ ...values, [counter]: value })
                }
              />
            </Field>
          );
        })}
      </div>
      {isLower && (
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={isReset}
            onChange={(event) => setIsReset(event.currentTarget.checked)}
          />
          Penghitung mesin direset
        </label>
      )}
      <ErrorText error={invalid ?? create.error} />
      <Button type="submit" className="h-11" disabled={create.isPending}>
        Simpan angka
      </Button>
    </form>
  );
}

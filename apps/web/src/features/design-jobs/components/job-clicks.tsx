import {
  createJobClicksSchema,
  type DesignJob,
  type JobClicks,
  type MachineClicks,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { EnteredBy } from '@/components/entered-by';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { VoidForm } from '@/components/void-form';
import {
  CounterSelect,
  describeClicks,
  useMachines,
} from '@/features/machines';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAddClicks, useVoidClicks } from '../hooks/use-design-jobs';

/** The clicks the job took on machines, so that they do not count as waste. */
export function JobClicksSection({ job }: { job: DesignJob }) {
  const machines = useMachines().data ?? [];
  const [voiding, setVoiding] = useState<JobClicks>();
  // A shop that tracks no machines has nothing to enter.
  if (machines.length === 0) return null;

  return (
    <section aria-label="Klik mesin" className="flex flex-col gap-2">
      <h3 className="font-bold">Klik mesin</h3>
      <p className="text-muted-foreground">
        Boleh kosong. Klik ini tidak dihitung sebagai kertas terbuang, dan stok
        tidak berubah.
      </p>
      {job.clicks.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {job.clicks.map((clicks) => {
            const text = describeClicks(machines, clicks);
            return (
              <li key={clicks.id} className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1 break-words">
                  <p className={cn(clicks.void && 'line-through')}>{text}</p>
                  <p className="text-muted-foreground">
                    {formatDateTime(clicks.createdAt)}
                    <EnteredBy username={clicks.enteredBy} />
                  </p>
                  {clicks.void && (
                    <p className="text-destructive">
                      Dibatalkan {formatDateTime(clicks.void.createdAt)}
                      <EnteredBy username={clicks.void.enteredBy} />:{' '}
                      {clicks.void.reason}
                    </p>
                  )}
                </div>
                {!clicks.void && (
                  <Button
                    variant="outline"
                    className="h-11"
                    aria-label={`Batalkan ${text}`}
                    onClick={() => setVoiding(clicks)}
                  >
                    Batalkan
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ClicksForm
        // Starts again with the next entry.
        key={job.clicks.length}
        jobId={job.id}
      />
      {voiding && (
        <VoidClicksDialog
          jobId={job.id}
          clicks={voiding}
          onClose={() => setVoiding(undefined)}
        />
      )}
    </section>
  );
}

function ClicksForm({ jobId }: { jobId: string }) {
  // Made once, so that a double click makes one entry.
  const [id] = useState(() => crypto.randomUUID());
  const [counter, setCounter] =
    useState<Pick<MachineClicks, 'machineId' | 'counter'> | null>(null);
  const [clicks, setClicks] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();
  const add = useAddClicks();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!counter) {
      setInvalid('Pilih mesinnya.');
      return;
    }
    const parsed = createJobClicksSchema.safeParse({
      id,
      ...counter,
      clicks: clicks ?? undefined,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) add.mutate({ jobId, ...parsed.data });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-40 flex-1">
          <Field label="Mesin">
            <CounterSelect
              emptyLabel="Pilih…"
              value={counter}
              onChange={setCounter}
            />
          </Field>
        </div>
        <div className="w-24">
          <Field label="Jumlah klik">
            <NumberInput value={clicks} onValueChange={setClicks} />
          </Field>
        </div>
        <Button
          type="submit"
          variant="outline"
          className="h-11"
          disabled={add.isPending}
        >
          Catat klik
        </Button>
      </div>
      <ErrorText error={invalid ?? add.error} />
    </form>
  );
}

function VoidClicksDialog({
  jobId,
  clicks,
  onClose,
}: {
  jobId: string;
  clicks: JobClicks;
  onClose: () => void;
}) {
  const save = useVoidClicks();
  return (
    <VoidForm
      title="Batalkan klik mesin"
      action="Batalkan klik"
      isPending={save.isPending}
      error={save.error}
      onSubmit={(input) =>
        save.mutate(
          { jobId, clicksId: clicks.id, ...input },
          { onSuccess: onClose },
        )
      }
      onClose={onClose}
    >
      Klik ini dihitung lagi sebagai kertas terbuang di mesinnya.
    </VoidForm>
  );
}

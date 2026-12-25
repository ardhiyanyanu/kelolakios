import { optionsKey } from '@kelolakios/shared';
import { NumberInput } from '@/components/number-input';
import { CounterSelect, useMachines } from '@/features/machines';
import {
  combinations,
  type MachineUse,
  type ServiceForm,
} from '../hooks/service-form';
import { describeOptions } from './option-labels';

/** The machine that makes one unit of each combination, and its clicks. */
export function MachineTable({
  form,
  onChange,
}: {
  form: ServiceForm;
  onChange: (part: Partial<ServiceForm>) => void;
}) {
  const hasMachines = (useMachines().data ?? []).length > 0;
  const setUse = (key: string, use: MachineUse | null) =>
    onChange({ machines: { ...form.machines, [key]: use } });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Mesin yang dipakai</p>
      <p className="text-xs text-muted-foreground">
        {hasMachines
          ? 'Klik adalah angka yang bertambah di mesin untuk satu lembar atau satuan yang dijual. Biasanya 1 untuk satu sisi dan 2 untuk dua sisi.'
          : 'Belum ada mesin. Tambahkan di menu Mesin.'}
      </p>
      {hasMachines && (
        <ul className="flex flex-col gap-2">
          {combinations(form).map((options) => {
            const key = optionsKey(options);
            const label = describeOptions(options) || 'Semua';
            const use = form.machines[key] ?? null;
            return (
              <li
                key={key}
                className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-2 md:grid-cols-[12rem_minmax(0,1fr)_5rem]"
              >
                <span className="max-md:col-span-2">{label}</span>
                <CounterSelect
                  aria-label={`Mesin untuk ${label}`}
                  emptyLabel="Tanpa mesin"
                  value={use}
                  onChange={(counter) =>
                    setUse(
                      key,
                      counter && {
                        ...counter,
                        clicks: use?.clicks ?? options.sides ?? 1,
                      },
                    )
                  }
                />
                {use && (
                  <NumberInput
                    aria-label={`Klik untuk ${label}`}
                    placeholder="Klik"
                    value={use.clicks}
                    onValueChange={(clicks) => setUse(key, { ...use, clicks })}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

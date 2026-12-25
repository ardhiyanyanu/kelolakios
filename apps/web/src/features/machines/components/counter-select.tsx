import {
  type Counter,
  countersOf,
  type MachineClicks,
} from '@kelolakios/shared';
import type { ComponentProps } from 'react';
import { Select } from '@/components/select';
import { useMachines } from '../hooks/use-machines';
import { describeCounter } from './counter-labels';

type MachineCounter = Pick<MachineClicks, 'machineId' | 'counter'>;

/** Chooses a machine and one of its counters at once. */
export function CounterSelect({
  value,
  emptyLabel,
  onChange,
  ...props
}: Omit<ComponentProps<typeof Select>, 'value' | 'onChange' | 'children'> & {
  value: MachineCounter | null;
  emptyLabel: string;
  onChange: (value: MachineCounter | null) => void;
}) {
  const machines = useMachines().data ?? [];

  return (
    <Select
      {...props}
      value={value ? `${value.machineId} ${value.counter}` : ''}
      onChange={(event) => {
        const [machineId, counter] = event.currentTarget.value.split(' ');
        onChange(
          machineId && counter
            ? { machineId, counter: counter as Counter }
            : null,
        );
      }}
    >
      <option value="">{emptyLabel}</option>
      {machines
        // A retired machine stays where it is already used.
        .filter(({ id, retired }) => !retired || id === value?.machineId)
        .flatMap(({ id: machineId, counting }) =>
          countersOf(counting).map((counter) => (
            <option
              key={`${machineId} ${counter}`}
              value={`${machineId} ${counter}`}
            >
              {describeCounter(machines, { machineId, counter })}
            </option>
          )),
        )}
    </Select>
  );
}

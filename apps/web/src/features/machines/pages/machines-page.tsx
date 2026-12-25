import { QueryContent } from '@/components/query-content';
import { MachineList } from '../components/machine-list';
import { useMachines } from '../hooks/use-machines';

export function MachinesPage() {
  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Mesin</h1>
      <QueryContent query={useMachines()}>
        {(machines) => <MachineList machines={machines} />}
      </QueryContent>
    </div>
  );
}

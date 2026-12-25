import type { Counter, Machine, MachineClicks } from '@kelolakios/shared';
import { formatNumber } from '@/lib/format';

export const COUNTER_LABELS: Record<Counter, string> = {
  'black-and-white': 'Hitam putih',
  colour: 'Warna',
  total: 'Total',
};

/** Such as "Canon · Hitam putih", or only the name when there is one counter. */
export function describeCounter(
  machines: Machine[],
  { machineId, counter }: Pick<MachineClicks, 'machineId' | 'counter'>,
): string {
  const name = machines.find(({ id }) => id === machineId)?.name ?? 'Mesin';
  return counter === 'total' ? name : `${name} · ${COUNTER_LABELS[counter]}`;
}

/** Such as "Canon · Hitam putih, 20 klik". */
export const describeClicks = (machines: Machine[], use: MachineClicks) =>
  `${describeCounter(machines, use)}, ${formatNumber(use.clicks)} klik`;

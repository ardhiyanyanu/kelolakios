import type { MachineResult } from '@kelolakios/shared';

type Figures = Omit<MachineResult, 'machineId' | 'name'>;

/** `null` when any of them is not known. */
const sumOfAll = (values: (number | null)[]) =>
  values.reduce<number | null>(
    (sum, value) => (sum === null || value === null ? null : sum + value),
    0,
  );

/** Leaves out machines that have no readings to compare. */
function sumOfKnown(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length === 0 ? null : known.reduce((a, b) => a + b, 0);
}

/** All machines together. */
export function totalOf(machines: MachineResult[]): Figures {
  const all = (key: keyof Figures) => sumOfAll(machines.map((m) => m[key]));
  const known = (key: keyof Figures) => sumOfKnown(machines.map((m) => m[key]));
  return {
    revenue: all('revenue') ?? 0,
    soldMaterial: all('soldMaterial'),
    wastedMaterial: all('wastedMaterial'),
    expenses: all('expenses') ?? 0,
    result: all('result'),
    clicks: known('clicks'),
    soldClicks: known('soldClicks'),
    jobClicks: known('jobClicks'),
    wasteClicks: known('wasteClicks'),
  };
}

/** Waste as a part of all clicks. */
export const wastePart = ({
  clicks,
  wasteClicks,
}: Pick<Figures, 'clicks' | 'wasteClicks'>) =>
  clicks ? (wasteClicks ?? 0) / clicks : null;

import type { DayRange, MachineResult, MeterReading } from '@kelolakios/shared';

interface OfMachine {
  machineId: string;
  day: string;
}

export interface MachineRecords {
  machines: { id: string; name: string; retired: boolean }[];
  revenue: (OfMachine & { amount: number })[];
  expenses: (OfMachine & { amount: number })[];
  /** Used up by what was sold. */
  materials: (OfMachine & { materialId: string; quantity: number })[];
  readings: Map<
    string,
    {
      day: string;
      use: MeterReading['use'];
      waste: { materialId: string; sheets: number } | null;
    }[]
  >;
}

/** What a quantity of a Material cost on a day. `null`: not known. */
type CostOf = (materialId: string, day: string, quantity: number) => number | null;

/**
 * The cost comes from the latest purchase on or before the day. `purchases` are
 * oldest first. Not rounded, because one sheet can cost part of a rupiah.
 */
export function materialCost(
  purchases: {
    materialId: string;
    day: string;
    quantity: number;
    amount: number;
  }[],
): CostOf {
  const byMaterial = Map.groupBy(purchases, (p) => p.materialId);
  return (materialId, day, quantity) => {
    const latest = byMaterial.get(materialId)?.findLast((p) => p.day <= day);
    return latest ? (latest.amount / latest.quantity) * quantity : null;
  };
}

/**
 * What each machine earned and cost in a period. A retired machine is left out
 * when it did nothing. `withoutCost` has the Material whose cost is not known.
 */
export function resultsOf(
  records: MachineRecords,
  { from, to }: DayRange,
  costOf: CostOf,
): { results: MachineResult[]; withoutCost: Set<string> } {
  const withoutCost = new Set<string>();
  const isIn = ({ day }: { day: string }) => from <= day && day <= to;

  function totalCost(
    uses: { materialId: string; day: string; quantity: number }[],
  ): number | null {
    let total: number | null = 0;
    for (const { materialId, day, quantity } of uses) {
      const cost = costOf(materialId, day, quantity);
      if (cost === null) withoutCost.add(materialId);
      total = cost === null || total === null ? null : total + cost;
    }
    return total === null ? null : Math.round(total);
  }

  const results = records.machines.flatMap(({ id, name, retired }) => {
    const ofMachine = <T extends OfMachine>(list: T[]) =>
      list.filter((row) => row.machineId === id && isIn(row));
    const readings = (records.readings.get(id) ?? []).filter(isIn);
    const uses = readings.flatMap(({ use }) => use ?? []);
    const clicksOf = (key: 'clicks' | 'sold' | 'jobs' | 'waste') =>
      uses.length === 0 ? null : sum(uses.map((use) => use[key]));

    const revenue = sum(ofMachine(records.revenue).map((r) => r.amount));
    const expenses = sum(ofMachine(records.expenses).map((r) => r.amount));
    const soldMaterial = totalCost(ofMachine(records.materials));
    const wastedMaterial = totalCost(
      readings.flatMap(({ day, waste }) =>
        waste && waste.sheets > 0
          ? [{ materialId: waste.materialId, day, quantity: waste.sheets }]
          : [],
      ),
    );
    const result: MachineResult = {
      machineId: id,
      name,
      revenue,
      soldMaterial,
      wastedMaterial,
      expenses,
      result:
        soldMaterial === null || wastedMaterial === null
          ? null
          : revenue - soldMaterial - wastedMaterial - expenses,
      clicks: clicksOf('clicks'),
      soldClicks: clicksOf('sold'),
      jobClicks: clicksOf('jobs'),
      wasteClicks: clicksOf('waste'),
    };
    const didNothing =
      revenue === 0 && expenses === 0 && soldMaterial === 0 && uses.length === 0;
    return retired && didNothing ? [] : [result];
  });
  return { results, withoutCost };
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

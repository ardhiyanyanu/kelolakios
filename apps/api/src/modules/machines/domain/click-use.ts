import type { ClickUse, Counter, MeterReading } from '@kelolakios/shared';

export interface CountedReading {
  id: string;
  isReset: boolean;
  values: { counter: Counter; value: number }[];
}

/** Clicks of one counter in an interval between readings. 1 is the first. */
export interface UsedClicks {
  interval: number;
  counter: Counter;
  clicks: number;
}

/**
 * Where the clicks before each reading went. `readings` are of one machine,
 * oldest first, without those that are voided.
 */
export function clickUses(
  readings: CountedReading[],
  sold: UsedClicks[],
  jobs: UsedClicks[],
): Map<string, NonNullable<MeterReading['use']>> {
  const uses = new Map<string, NonNullable<MeterReading['use']>>();
  for (const [interval, reading] of readings.entries()) {
    const before = readings[interval - 1];
    // What was counted before a reset is not known.
    if (!before || reading.isReset) continue;

    const used = (list: UsedClicks[], counter: Counter) =>
      sum(
        list.filter((u) => u.interval === interval && u.counter === counter),
        (u) => u.clicks,
      );
    const counters = reading.values.map(({ counter, value }) => {
      const start = before.values.find((v) => v.counter === counter)!.value;
      const use = { sold: used(sold, counter), jobs: used(jobs, counter) };
      const clicks = value - start;
      return { counter, clicks, ...use, waste: clicks - use.sold - use.jobs };
    });
    // Only after the reading of a reset was voided.
    if (counters.some(({ clicks }) => clicks < 0)) continue;

    const total = (key: keyof ClickUse) => sum(counters, (c) => c[key]);
    uses.set(reading.id, {
      clicks: total('clicks'),
      sold: total('sold'),
      jobs: total('jobs'),
      waste: total('waste'),
      counters,
    });
  }
  return uses;
}

const sum = <T>(list: T[], valueOf: (item: T) => number) =>
  list.reduce((total, item) => total + valueOf(item), 0);

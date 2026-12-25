import { expect, it } from 'vitest';
import { clickUses } from './click-use.js';

const reading = (id: string, bw: number, colour: number, isReset = false) => ({
  id,
  isReset,
  values: [
    { counter: 'black-and-white' as const, value: bw },
    { counter: 'colour' as const, value: colour },
  ],
});

it('leaves as waste what was not sold or used by a Design Job', () => {
  const uses = clickUses(
    [reading('r1', 1_000, 50), reading('r2', 1_105, 80), reading('r3', 1_105, 80)],
    [
      { interval: 1, counter: 'black-and-white', clicks: 100 },
      { interval: 1, counter: 'colour', clicks: 10 },
      { interval: 2, counter: 'colour', clicks: 3 },
    ],
    [{ interval: 1, counter: 'colour', clicks: 20 }],
  );

  expect([...uses.keys()]).toEqual(['r2', 'r3']);
  expect(uses.get('r2')).toEqual({
    clicks: 135,
    sold: 110,
    jobs: 20,
    waste: 5,
    counters: [
      { counter: 'black-and-white', clicks: 105, sold: 100, jobs: 0, waste: 5 },
      { counter: 'colour', clicks: 30, sold: 10, jobs: 20, waste: 0 },
    ],
  });
  // Sold, but not printed yet.
  expect(uses.get('r3')!.waste).toBe(-3);
});

it('does not guess the clicks before a reset', () => {
  const uses = clickUses(
    [reading('r1', 1_000, 0), reading('r2', 5, 0, true), reading('r3', 25, 0)],
    [],
    [],
  );

  expect([...uses.keys()]).toEqual(['r3']);
  expect(uses.get('r3')!.clicks).toBe(20);
  // Without the reading of the reset, the counter went down.
  expect(clickUses([reading('r1', 1_000, 0), reading('r3', 25, 0)], [], []).size).toBe(0);
});

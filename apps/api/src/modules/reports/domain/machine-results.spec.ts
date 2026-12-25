import { describe, expect, it } from 'vitest';
import {
  type MachineRecords,
  materialCost,
  resultsOf,
} from './machine-results.js';

const day = '2026-12-10';
const december = { from: '2026-12-01', to: '2026-12-31' };

describe('materialCost', () => {
  const costOf = materialCost([
    { materialId: 'a4', day: '2026-12-01', quantity: 500, amount: 40_000 },
    { materialId: 'a4', day, quantity: 500, amount: 30_000 },
  ]);

  it('uses the latest purchase on or before the day', () => {
    expect(costOf('a4', '2026-12-09', 10)).toBe(800);
    expect(costOf('a4', day, 10)).toBe(600);
  });

  it('is not known before the first purchase', () => {
    expect(costOf('a4', '2026-11-30', 10)).toBeNull();
    expect(costOf('a3', day, 10)).toBeNull();
  });
});

describe('resultsOf', () => {
  const records = (change: Partial<MachineRecords> = {}): MachineRecords => ({
    machines: [{ id: 'm', name: 'Canon', retired: false }],
    revenue: [],
    expenses: [],
    materials: [],
    readings: new Map(),
    ...change,
  });

  it('rounds the sum, not each sheet', () => {
    const { results } = resultsOf(
      records({
        materials: ['2026-12-10', '2026-12-11', '2026-12-12'].map((on) => ({
          machineId: 'm',
          day: on,
          materialId: 'a4',
          quantity: 1,
        })),
      }),
      december,
      () => 0.5,
    );

    expect(results[0]).toMatchObject({ soldMaterial: 2, result: -2 });
  });

  it('leaves out a retired machine that did nothing', () => {
    const machines = [{ id: 'm', name: 'Canon', retired: true }];
    const revenue = [{ machineId: 'm', day, amount: 1 }];

    const of = (change: Partial<MachineRecords>) =>
      resultsOf(records({ machines, ...change }), december, () => null).results;

    expect(of({})).toEqual([]);
    expect(of({ revenue })).toHaveLength(1);
  });
});

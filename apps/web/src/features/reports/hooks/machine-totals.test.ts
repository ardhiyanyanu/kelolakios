import type { MachineResult } from '@kelolakios/shared';
import { expect, it } from 'vitest';
import { totalOf, wastePart } from './machine-totals';

const machine = (change: Partial<MachineResult>): MachineResult => ({
  machineId: 'm',
  name: 'Canon',
  revenue: 100,
  soldMaterial: 20,
  wastedMaterial: 5,
  expenses: 10,
  result: 65,
  clicks: 200,
  soldClicks: 180,
  jobClicks: 10,
  wasteClicks: 10,
  ...change,
});

it('adds up the machines, and does not hide a cost that is not known', () => {
  const total = totalOf([
    machine({}),
    machine({ soldMaterial: null, result: null }),
  ]);

  expect(total).toMatchObject({
    revenue: 200,
    soldMaterial: null,
    wastedMaterial: 10,
    result: null,
  });
});

it('shows waste as a part of the clicks that were counted', () => {
  const unread = machine({ clicks: null, wasteClicks: null });

  expect(wastePart(totalOf([machine({}), unread]))).toBe(0.05);
  expect(wastePart(totalOf([unread]))).toBeNull();
});

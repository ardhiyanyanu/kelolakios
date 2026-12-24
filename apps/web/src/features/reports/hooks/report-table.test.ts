import { expect, it } from 'vitest';
import { toExcelSheet, toTable } from './report-table';

it('gives Excel numbers and dates, not text', () => {
  const sheet = toExcelSheet(
    toTable({
      title: 'Harian',
      columns: [
        { label: 'Tanggal', type: 'day', value: (row) => row.day },
        { label: 'Laba', type: 'rupiah', value: (row) => row.profit },
        { label: 'Selisih', type: 'rupiah', value: () => null },
      ],
      rows: [{ day: '2026-12-24', profit: -5_000 }],
      total: ['Total', -5_000, null],
    }),
  );

  expect(sheet).toEqual({
    name: 'Harian',
    headers: ['Tanggal', 'Laba (Rp)', 'Selisih (Rp)'],
    rows: [[new Date('2026-12-24'), -5_000, null]],
    total: ['Total', -5_000, null],
  });
});

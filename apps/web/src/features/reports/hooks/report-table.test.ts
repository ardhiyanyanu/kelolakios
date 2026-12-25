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
        { label: 'Terbuang', type: 'percent', value: () => 0.05 },
      ],
      rows: [{ day: '2026-12-24', profit: -5_000 }],
      total: ['Total', -5_000, null, 0.05],
    }),
  );

  expect(sheet).toEqual({
    name: 'Harian',
    headers: ['Tanggal', 'Laba (Rp)', 'Selisih (Rp)', 'Terbuang'],
    rows: [[new Date('2026-12-24'), -5_000, null, { percent: 0.05 }]],
    total: ['Total', -5_000, null, { percent: 0.05 }],
  });
});

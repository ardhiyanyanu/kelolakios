import { formatRupiah } from '@/lib/format';

/** Counted minus expected, in words. */
export function describeDifference(difference: number): string {
  if (difference === 0) return 'Pas';
  return difference < 0
    ? `Kurang ${formatRupiah(-difference)}`
    : `Lebih ${formatRupiah(difference)}`;
}

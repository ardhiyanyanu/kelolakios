import type { MenuItem } from '@/components/app-shell';

/** In the order of docs/design.md. The first screen is Kasir. */
export const MENU: MenuItem[] = [
  { label: 'Kasir', path: '/' },
  { label: 'Sesi Kas', path: '/sesi-kas' },
  { label: 'Desain', path: '/desain' },
  { label: 'Stok', path: '/stok' },
  { label: 'Harga', path: '/harga' },
  { label: 'Biaya', path: '/biaya' },
  { label: 'Laporan', path: '/laporan' },
];

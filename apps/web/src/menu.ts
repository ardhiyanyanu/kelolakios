import {
  ChartColumnIcon,
  HistoryIcon,
  PackageIcon,
  PaletteIcon,
  ReceiptTextIcon,
  ShoppingCartIcon,
  StoreIcon,
  TagIcon,
} from 'lucide-react';
import type { MenuGroup } from '@/components/app-shell';

/** In the order of docs/design.md. The first screen is Kasir. */
export const MENU: MenuGroup[] = [
  {
    items: [
      { label: 'Kasir', path: '/', icon: ShoppingCartIcon },
      { label: 'Desain', path: '/desain', icon: PaletteIcon },
    ],
  },
  {
    label: 'Admin',
    items: [
      { label: 'Stok', path: '/stok', icon: PackageIcon },
      { label: 'Harga', path: '/harga', icon: TagIcon },
      { label: 'Biaya', path: '/biaya', icon: ReceiptTextIcon },
      { label: 'Laporan', path: '/laporan', icon: ChartColumnIcon },
      { label: 'Riwayat Kas', path: '/riwayat-kas', icon: HistoryIcon },
      { label: 'Data Toko', path: '/data-toko', icon: StoreIcon },
    ],
  },
];

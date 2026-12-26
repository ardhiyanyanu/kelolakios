import type { AccessModule } from '@kelolakios/shared';
import {
  ChartColumnIcon,
  FileInputIcon,
  HistoryIcon,
  PackageIcon,
  PaletteIcon,
  PrinterIcon,
  ReceiptTextIcon,
  ShoppingCartIcon,
  StoreIcon,
  TagIcon,
  UsersIcon,
} from 'lucide-react';
import type { MenuGroup, MenuItem } from '@/components/app-shell';

interface AppMenuGroup extends MenuGroup {
  /** `module`: shown to those who may read it. */
  items: (MenuItem & { module: AccessModule })[];
}

/** In the order of docs/design.md. The first screen is Kasir. */
export const MENU: AppMenuGroup[] = [
  {
    items: [
      { label: 'Kasir', path: '/', icon: ShoppingCartIcon, module: 'sales' },
      {
        label: 'Desain',
        path: '/desain',
        icon: PaletteIcon,
        module: 'design-jobs',
      },
      {
        label: 'Pesanan Cetak',
        path: '/pesanan-cetak',
        icon: FileInputIcon,
        module: 'print-orders',
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      { label: 'Stok', path: '/stok', icon: PackageIcon, module: 'stock' },
      { label: 'Harga', path: '/harga', icon: TagIcon, module: 'price-list' },
      {
        label: 'Mesin',
        path: '/mesin',
        icon: PrinterIcon,
        module: 'machines',
      },
      {
        label: 'Biaya',
        path: '/biaya',
        icon: ReceiptTextIcon,
        module: 'expenses',
      },
      {
        label: 'Laporan',
        path: '/laporan',
        icon: ChartColumnIcon,
        module: 'reports',
      },
      {
        label: 'Riwayat Kas',
        path: '/riwayat-kas',
        icon: HistoryIcon,
        module: 'cash-session',
      },
      {
        label: 'Data Toko',
        path: '/data-toko',
        icon: StoreIcon,
        module: 'shop',
      },
      {
        label: 'Pengguna',
        path: '/pengguna',
        icon: UsersIcon,
        module: 'users',
      },
    ],
  },
];

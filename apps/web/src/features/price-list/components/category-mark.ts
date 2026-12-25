import type { Category, CategoryIcon } from '@kelolakios/shared';
import {
  BookIcon,
  CopyIcon,
  FileTextIcon,
  GiftIcon,
  ImageIcon,
  type LucideIcon,
  PackageIcon,
  PaletteIcon,
  PenIcon,
  PrinterIcon,
  ScissorsIcon,
  ShapesIcon,
  ShirtIcon,
  StampIcon,
} from 'lucide-react';
import type { Tone } from '@/lib/tone';

/** The name for items without a Category, or in one that is retired. */
export const NO_CATEGORY = 'Lainnya';

export const CATEGORY_ICONS: Record<
  CategoryIcon,
  { icon: LucideIcon; label: string }
> = {
  copy: { icon: CopyIcon, label: 'Salinan' },
  printer: { icon: PrinterIcon, label: 'Printer' },
  book: { icon: BookIcon, label: 'Buku' },
  pen: { icon: PenIcon, label: 'Pena' },
  image: { icon: ImageIcon, label: 'Gambar' },
  palette: { icon: PaletteIcon, label: 'Palet' },
  scissors: { icon: ScissorsIcon, label: 'Gunting' },
  stamp: { icon: StampIcon, label: 'Stempel' },
  file: { icon: FileTextIcon, label: 'Berkas' },
  package: { icon: PackageIcon, label: 'Kotak' },
  gift: { icon: GiftIcon, label: 'Hadiah' },
  shirt: { icon: ShirtIcon, label: 'Kaus' },
};

/** The icon and colour of a Category. Grey for `null`. */
export const categoryMark = (
  category: Pick<Category, 'icon' | 'colour'> | null,
): { icon: LucideIcon; tone: Tone } =>
  category
    ? { icon: CATEGORY_ICONS[category.icon].icon, tone: category.colour }
    : { icon: ShapesIcon, tone: 'gray' };

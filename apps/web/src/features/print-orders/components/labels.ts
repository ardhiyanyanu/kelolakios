import type {
  PrintOptions,
  PrintOrderStatus,
} from '@kelolakios/shared';
import type { Tone } from '@/lib/tone';

export const COLOUR_LABELS: Record<PrintOptions['colour'], string> = {
  'black-and-white': 'Hitam putih',
  colour: 'Warna',
};

export const PAPER_LABELS: Record<PrintOptions['paper'], string> = {
  plain: 'Kertas biasa',
  photo: 'Kertas foto',
  sticker: 'Kertas stiker',
};

export const SIDES_LABELS: Record<PrintOptions['sides'], string> = {
  1: '1 sisi',
  2: 'Bolak-balik',
};

export const STATUS_LABELS: Record<PrintOrderStatus, string> = {
  waiting: 'Menunggu',
  taken: 'Diambil',
  done: 'Selesai',
};

export const STATUS_TONES: Record<PrintOrderStatus, Tone> = {
  waiting: 'orange',
  taken: 'blue',
  done: 'green',
};

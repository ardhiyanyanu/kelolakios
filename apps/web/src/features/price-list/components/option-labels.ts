import type { ServiceOptions } from '@kelolakios/shared';

export const COLOUR_LABELS = {
  'black-and-white': 'Hitam putih',
  colour: 'Warna',
} as const;

export const SIDES_LABELS = { 1: '1 sisi', 2: '2 sisi' } as const;

/** Such as "A4 · Hitam putih · 2 sisi". Empty when no option applies. */
export function describeOptions(options: ServiceOptions): string {
  return [
    options.paperSize,
    options.colour && COLOUR_LABELS[options.colour],
    options.sides && SIDES_LABELS[options.sides],
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Sets the colours of `bg-tone`, `text-tone`, `border-tone` and `bg-tint`. */
export const TONES = {
  blue: 'tone-blue',
  green: 'tone-green',
  orange: 'tone-orange',
  red: 'tone-red',
  violet: 'tone-violet',
  pink: 'tone-pink',
  teal: 'tone-teal',
  gray: 'tone-gray',
} as const;

export type Tone = keyof typeof TONES;

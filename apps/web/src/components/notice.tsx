import type { ComponentProps } from 'react';
import { type Tone, TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';

/** A message on a coloured background, such as a warning. */
export function Notice({
  tone = 'orange',
  className,
  ...props
}: ComponentProps<'p'> & { tone?: Tone }) {
  return (
    <p
      className={cn(TONES[tone], 'rounded-xl bg-tint p-3', className)}
      {...props}
    />
  );
}

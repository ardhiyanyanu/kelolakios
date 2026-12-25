import type { ReactNode } from 'react';
import { type Tone, TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';

/** A short word about the state of a record, in the colour of that state. */
export function StatusLabel({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        TONES[tone],
        'inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-tone',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-tone" />
      {children}
    </span>
  );
}

import type { ReactNode } from 'react';
import { type Tone, TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';

/** The main figures of a screen, above its list. Holds `SummaryCard`s. */
export function SummaryCards({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2 md:gap-3">
      {children}
    </dl>
  );
}

export function SummaryCard({
  label,
  tone,
  children,
}: {
  label: string;
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        TONES[tone],
        'min-w-0 rounded-xl border border-t-3 border-t-tone bg-card px-3 py-2',
      )}
    >
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-bold break-words tabular-nums">{children}</dd>
    </div>
  );
}

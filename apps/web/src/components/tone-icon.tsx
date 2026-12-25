import type { LucideIcon } from 'lucide-react';
import { type Tone, TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';

/** An icon on a small coloured square. */
export function ToneIcon({ icon: Icon, tone }: { icon: LucideIcon; tone: Tone }) {
  return (
    <span
      aria-hidden
      className={cn(
        TONES[tone],
        'grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-tone',
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

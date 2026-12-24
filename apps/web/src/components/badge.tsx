import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Badge({
  tone = 'plain',
  children,
}: {
  tone?: 'plain' | 'warning';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-block rounded px-2 py-0.5 text-xs font-medium',
        tone === 'warning' ? 'bg-amber-100 text-amber-950' : 'bg-muted',
      )}
    >
      {children}
    </span>
  );
}

import type { ReactNode } from 'react';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** One row on a PC, a stacked card on a phone. */
export function PriceListItem({
  name,
  retired,
  canChange,
  busy,
  error,
  onEdit,
  onRetire,
  children,
}: {
  name: string;
  retired: boolean;
  canChange: boolean;
  busy: boolean;
  error: unknown;
  onEdit: () => void;
  onRetire: (retired: boolean) => void;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-2 p-3 md:flex-row md:items-center">
      <div className={cn('min-w-0 flex-1', retired && 'opacity-60')}>
        <p className="font-medium break-words">
          {name}
          {retired && (
            <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
              Tidak dijual
            </span>
          )}
        </p>
        <div className="text-sm text-muted-foreground">{children}</div>
        <ErrorText error={error} />
      </div>
      {canChange && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Ubah ${name}`}
            onClick={onEdit}
          >
            Ubah
          </Button>
          <Button
            variant="outline"
            className="h-11"
            disabled={busy}
            aria-label={`${retired ? 'Jual lagi' : 'Berhenti jual'} ${name}`}
            onClick={() => onRetire(!retired)}
          >
            {retired ? 'Jual lagi' : 'Berhenti jual'}
          </Button>
        </div>
      )}
    </li>
  );
}

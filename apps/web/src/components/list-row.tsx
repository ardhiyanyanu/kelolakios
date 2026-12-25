import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Tone } from '@/lib/tone';
import { cn } from '@/lib/utils';
import { ToneIcon } from './tone-icon';

/** Holds `ListRow`s. Shows nothing when there are none. */
export function RowList({ children }: { children: ReactNode }) {
  return (
    <ul className="@container divide-y overflow-hidden rounded-xl border bg-card empty:hidden">
      {children}
    </ul>
  );
}

interface Props {
  icon: LucideIcon;
  tone: Tone;
  title: ReactNode;
  detail?: ReactNode;
  /** `StatusLabel`s. */
  status?: ReactNode;
  /** On the right, such as the amount. */
  value?: ReactNode;
  /** Under `value`. */
  valueDetail?: ReactNode;
  /** For a record that is retired or voided. */
  faded?: boolean;
  /** Its panel is open. */
  chosen?: boolean;
  /** Makes the whole row a button. */
  onOpen?: () => void;
  /** Buttons of a row that does not open. */
  actions?: ReactNode;
}

/** One record in a list. In a narrow list, its status goes below the text. */
export function ListRow({
  icon,
  tone,
  title,
  detail,
  status,
  value,
  valueDetail,
  faded = false,
  chosen = false,
  onOpen,
  actions,
}: Props) {
  const content = (
    <>
      <ToneIcon icon={icon} tone={tone} />
      <span className={cn('min-w-0 flex-1 break-words', faded && 'opacity-65')}>
        <span className="block font-medium">{title}</span>
        {detail && (
          <span className="block text-sm text-muted-foreground">{detail}</span>
        )}
        {status && (
          <span className="mt-1 flex flex-wrap gap-1 @xl:hidden">{status}</span>
        )}
      </span>
      {status && (
        <span className="hidden shrink-0 gap-1 @xl:flex">{status}</span>
      )}
      {value !== undefined && (
        <span className="shrink-0 text-right tabular-nums @xl:min-w-28">
          <strong
            className={cn('block', faded && 'text-muted-foreground line-through')}
          >
            {value}
          </strong>
          {valueDetail && (
            <span className="block text-sm text-muted-foreground">
              {valueDetail}
            </span>
          )}
        </span>
      )}
    </>
  );
  const layout = 'flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left';

  return (
    <li>
      {onOpen ? (
        <button
          type="button"
          aria-expanded={chosen}
          className={cn(
            layout,
            'outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
            chosen
              ? 'bg-blue-50 shadow-[inset_3px_0_var(--primary)]'
              : 'hover:bg-muted',
          )}
          onClick={onOpen}
        >
          {content}
        </button>
      ) : (
        <div className={cn(layout, 'flex-wrap')}>
          {content}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
    </li>
  );
}

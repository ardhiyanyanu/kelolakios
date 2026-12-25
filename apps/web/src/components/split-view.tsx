import { XIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { Button } from '@/components/ui/button';
import { useIsPhone } from '@/lib/use-is-phone';
import { cn } from '@/lib/utils';
import { Modal } from './modal';

export interface Panel {
  /** Of the record. Another record starts with a fresh panel. */
  id: string;
  title: string;
  content: ReactNode;
}

/**
 * A list, and the record that is chosen in it: in a panel beside the list on a
 * PC, over the screen on a phone.
 */
export function SplitView({
  panel,
  onClose,
  children,
}: {
  /** `undefined`: nothing is chosen, and the list takes the whole width. */
  panel: Panel | undefined;
  onClose: () => void;
  children: ReactNode;
}) {
  const isPhone = useIsPhone();
  const titleId = useId();

  return (
    <div
      className={cn(
        'grid items-start gap-4',
        panel && 'md:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)]',
      )}
    >
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
      {panel && !isPhone && (
        <section
          key={panel.id}
          aria-labelledby={titleId}
          className="sticky top-4 flex max-h-[calc(100svh-2rem)] min-w-0 flex-col gap-4 overflow-y-auto rounded-xl border bg-card p-4 text-sm"
        >
          <div className="flex items-start gap-2">
            <h2
              id={titleId}
              className="min-w-0 flex-1 self-center text-lg font-bold break-words"
            >
              {panel.title}
            </h2>
            <Button
              variant="ghost"
              className="-my-1 -mr-2 size-11"
              aria-label="Tutup panel"
              onClick={onClose}
            >
              <XIcon />
            </Button>
          </div>
          {panel.content}
        </section>
      )}
      {panel && isPhone && (
        <Modal key={panel.id} title={panel.title} onClose={onClose}>
          {panel.content}
        </Modal>
      )}
    </div>
  );
}

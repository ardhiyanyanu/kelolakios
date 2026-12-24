import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/** A dialog that fills the screen on a phone. */
export function Modal({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          'max-h-svh content-start overflow-y-auto max-md:inset-0 max-md:h-svh max-md:max-w-none max-md:translate-none max-md:rounded-none md:max-h-[90svh]',
          wide ? 'md:max-w-3xl' : 'md:max-w-md',
        )}
      >
        <DialogTitle className="pr-10 text-lg font-bold">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

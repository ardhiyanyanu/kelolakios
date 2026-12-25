import { type ReactNode, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { type Paper, PrintArea } from './print-area';

/** Shows what goes on paper, with the button that prints it. */
export function PrintPreview({
  phoneNote,
  paper,
  children,
}: {
  /** Shown instead of the button on a phone, which cannot print. */
  phoneNote: string;
  /** A receipt, unless it says otherwise. */
  paper?: Paper;
  children: ReactNode;
}) {
  const printArea = useRef<PrintArea>(null);

  return (
    <>
      <div className="justify-self-center border p-2">{children}</div>
      <PrintArea ref={printArea} paper={paper}>
        {children}
      </PrintArea>
      <Button
        autoFocus
        className="hidden h-11 md:flex"
        onClick={() => printArea.current?.print()}
      >
        Cetak
      </Button>
      <p className="text-center text-muted-foreground md:hidden">{phoneNote}</p>
    </>
  );
}

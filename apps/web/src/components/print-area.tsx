import {
  type ReactNode,
  type RefObject,
  useImperativeHandle,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';

const PIXELS_PER_MM = 96 / 25.4;
/** Paper above and below the text, so that the cutter does not touch it. */
const SPARE_MM = 6;

/** A receipt is on a 58 mm roll. */
export type Paper = 'receipt' | 'A4';

export interface PrintArea {
  print: () => void;
}

/**
 * Holds what goes on paper. It is out of sight on the screen, and the only
 * thing that is visible when printing (see index.css).
 */
export function PrintArea({
  ref,
  paper = 'receipt',
  children,
}: {
  ref: RefObject<PrintArea | null>;
  paper?: Paper;
  children: ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    print() {
      if (!area.current) return;
      const style = document.createElement('style');
      style.textContent = `@page { size: ${pageSize(area.current, paper)}; margin: 0; }`;
      document.head.append(style);
      window.addEventListener('afterprint', () => style.remove(), {
        once: true,
      });
      window.print();
    },
  }));

  return createPortal(
    <div ref={area} className="print-area" data-paper={paper} aria-hidden>
      {children}
    </div>,
    document.body,
  );
}

function pageSize(area: HTMLElement, paper: Paper): string {
  if (paper === 'A4') return 'A4';
  // The paper is a roll. A page as long as the text prevents page breaks.
  const height = Math.ceil(area.scrollHeight / PIXELS_PER_MM + SPARE_MM);
  return `58mm ${height}mm`;
}

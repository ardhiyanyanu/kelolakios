import { type ReactNode, type RefObject, useImperativeHandle, useRef } from 'react';
import { createPortal } from 'react-dom';

const PIXELS_PER_MM = 96 / 25.4;
/** Paper above and below the text, so that the cutter does not touch it. */
const SPARE_MM = 6;

export interface PrintArea {
  print: () => void;
}

/**
 * Holds what goes on paper. It is out of sight on the screen, and the only
 * thing that is visible when printing (see index.css).
 */
export function PrintArea({
  ref,
  children,
}: {
  ref: RefObject<PrintArea | null>;
  children: ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    print() {
      if (!area.current) return;
      // The paper is a roll. A page as long as the text prevents page breaks.
      const height = Math.ceil(
        area.current.scrollHeight / PIXELS_PER_MM + SPARE_MM,
      );
      const style = document.createElement('style');
      style.textContent = `@page { size: 58mm ${height}mm; margin: 0; }`;
      document.head.append(style);
      window.addEventListener('afterprint', () => style.remove(), {
        once: true,
      });
      window.print();
    },
  }));

  return createPortal(
    <div ref={area} className="print-area" aria-hidden>
      {children}
    </div>,
    document.body,
  );
}

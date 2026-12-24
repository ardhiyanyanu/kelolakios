import type { KeyboardEvent, PointerEvent } from 'react';
import { cn } from '@/lib/utils';

const KEY_STEP = 16;

interface Props {
  label: string;
  /** Width in pixels of the column to the right of the divider. */
  width: number;
  min: number;
  /** The least that the column to the left keeps, in pixels. */
  minLeft: number;
  onResize: (width: number) => void;
  /** Called on a double click. */
  onReset: () => void;
  className?: string;
}

/**
 * Drag it, or use the left and right arrow keys, to resize the column to its
 * right. It must sit between the two columns of a grid.
 */
export function ColumnDivider({
  label,
  width,
  min,
  minLeft,
  onResize,
  onReset,
  className,
}: Props) {
  function resize(divider: HTMLElement, wanted: number) {
    const max =
      divider.parentElement!.clientWidth - divider.offsetWidth - minLeft;
    onResize(Math.round(Math.max(min, Math.min(wanted, max))));
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const divider = event.currentTarget;
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const right = divider.parentElement!.getBoundingClientRect().right;
    resize(divider, right - event.clientX - divider.offsetWidth / 2);
  }

  function pressKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: KEY_STEP, ArrowRight: -KEY_STEP }[event.key];
    if (!step) return;
    event.preventDefault();
    // The shown width can be less than `width` in a small window.
    const column = event.currentTarget.nextElementSibling as HTMLElement;
    resize(event.currentTarget, column.offsetWidth + step);
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      tabIndex={0}
      title="Geser untuk mengubah lebar. Klik dua kali untuk ukuran awal."
      className={cn(
        'group cursor-col-resize touch-none items-center justify-center outline-none select-none',
        className,
      )}
      onPointerDown={(event) => {
        if (event.button === 0) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onPointerMove={drag}
      onKeyDown={pressKey}
      onDoubleClick={onReset}
    >
      <span className="h-16 w-1.5 rounded-full bg-border group-hover:bg-primary group-focus-visible:bg-primary group-active:bg-primary" />
    </div>
  );
}

import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** One of several choices. The chosen one is marked. */
export function ChoiceButton({
  chosen,
  className,
  ...props
}: ComponentProps<typeof Button> & { chosen: boolean }) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={chosen}
      className={cn(
        'h-11 min-w-11',
        chosen &&
          'border-primary bg-blue-50 font-semibold text-primary hover:bg-blue-50 hover:text-primary',
        className,
      )}
      {...props}
    />
  );
}

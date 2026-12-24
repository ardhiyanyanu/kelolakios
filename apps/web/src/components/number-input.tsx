import { type ComponentProps, useState } from 'react';
import { Input } from '@/components/ui/input';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/** A whole number, shown with thousand separators. Empty is `null`. */
export function NumberInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
}) {
  // Keeps a lone minus sign while the user types the digits after it.
  const [text, setText] = useState('');
  const shown = value === null ? (text === '-' ? '-' : '') : formatNumber(value);

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={cn('h-11 text-right tabular-nums', className)}
      value={shown}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const typed = event.currentTarget.value;
        setText(typed.trim());
        onValueChange(parse(typed));
      }}
    />
  );
}

function parse(text: string): number | null {
  const digits = text.replaceAll(/\D/g, '').slice(0, 12);
  if (digits === '') return null;
  const value = Number(digits);
  // A negative number stays negative, so that the form can refuse it.
  return text.trim().startsWith('-') ? -value : value;
}

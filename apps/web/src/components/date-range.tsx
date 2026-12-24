import { type DayRange, shopToday } from '@kelolakios/shared';
import { Button } from './ui/button';
import { Field } from './field';
import { Input } from './ui/input';

const daysBefore = (day: string, days: number) =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);

/** The first day of this month up to today. */
export function thisMonth(): DayRange {
  const today = shopToday();
  return { from: `${today.slice(0, 8)}01`, to: today };
}

const SHORTCUTS: { label: string; range: () => DayRange }[] = [
  { label: 'Hari ini', range: () => ({ from: shopToday(), to: shopToday() }) },
  {
    label: '7 hari',
    range: () => ({ from: daysBefore(shopToday(), 6), to: shopToday() }),
  },
  { label: 'Bulan ini', range: thisMonth },
];

export function DateRange({
  value,
  onChange,
}: {
  value: DayRange;
  onChange: (value: DayRange) => void;
}) {
  // The other end follows, so that the range is never reversed.
  const change = (part: Partial<DayRange>) => {
    const next = { ...value, ...part };
    if (next.from > next.to) {
      onChange(part.from ? { ...next, to: next.from } : { ...next, from: next.to });
    } else {
      onChange(next);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="w-40">
        <Field label="Dari tanggal">
          <Input
            type="date"
            className="h-11"
            value={value.from}
            max={shopToday()}
            // Clearing the field gives an empty text, which is not a day.
            onChange={(event) =>
              event.currentTarget.value &&
              change({ from: event.currentTarget.value })
            }
          />
        </Field>
      </div>
      <div className="w-40">
        <Field label="Sampai tanggal">
          <Input
            type="date"
            className="h-11"
            value={value.to}
            max={shopToday()}
            onChange={(event) =>
              event.currentTarget.value &&
              change({ to: event.currentTarget.value })
            }
          />
        </Field>
      </div>
      {SHORTCUTS.map(({ label, range }) => (
        <Button
          key={label}
          variant="outline"
          className="h-11"
          onClick={() => onChange(range())}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

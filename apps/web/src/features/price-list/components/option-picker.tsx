import type { ServiceOptions, ServiceVariant } from '@kelolakios/shared';
import { ChoiceButton } from '@/components/choice-button';
import { COLOUR_LABELS, SIDES_LABELS } from './option-labels';

const OPTIONS: {
  name: keyof ServiceOptions;
  title: string;
  label: (options: ServiceOptions) => string;
}[] = [
  { name: 'paperSize', title: 'Kertas', label: (o) => o.paperSize ?? '' },
  {
    name: 'colour',
    title: 'Warna',
    label: (o) => (o.colour ? COLOUR_LABELS[o.colour] : ''),
  },
  {
    name: 'sides',
    title: 'Sisi',
    label: (o) => (o.sides ? SIDES_LABELS[o.sides] : ''),
  },
];

/** Chooses a variant by its options. Shows nothing when there are none. */
export function OptionPicker({
  variants,
  value,
  onChange,
}: {
  variants: ServiceVariant[];
  value: ServiceVariant;
  onChange: (variant: ServiceVariant) => void;
}) {
  return OPTIONS.filter(({ name }) => value[name] !== null).map(
    ({ name, title, label }) => {
      const choices = new Map(variants.map((v) => [v[name], v]));
      return (
        <div key={name} role="group" aria-label={title}>
          <p className="mb-1 text-sm text-muted-foreground">{title}</p>
          <div className="flex flex-wrap gap-2">
            {[...choices].map(([choice, example]) => (
              <ChoiceButton
                key={String(choice)}
                chosen={value[name] === choice}
                onClick={() =>
                  onChange(closest(variants, { ...value, [name]: choice }, name))
                }
              >
                {label(example)}
              </ChoiceButton>
            ))}
          </div>
        </div>
      );
    },
  );
}

/**
 * Not every combination is sold. Keeps the option that was just chosen, and
 * as many of the others as possible.
 */
export function closest(
  variants: ServiceVariant[],
  wanted: ServiceOptions,
  chosen: keyof ServiceOptions,
): ServiceVariant {
  const matches = (v: ServiceVariant) =>
    OPTIONS.filter(({ name }) => v[name] === wanted[name]).length;
  return variants
    .filter((v) => v[chosen] === wanted[chosen])
    .reduce((best, v) => (matches(v) > matches(best) ? v : best));
}

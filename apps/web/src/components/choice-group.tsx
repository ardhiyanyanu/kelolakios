import { ChoiceButton } from './choice-button';

/** A labelled choice of a few. Nothing is chosen while `value` is undefined. */
export function ChoiceGroup<T extends string | number | boolean>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <ChoiceButton
            key={String(option.value)}
            chosen={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

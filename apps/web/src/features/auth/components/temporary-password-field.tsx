import { Field } from '@/components/field';
import { Input } from '@/components/ui/input';

/** Readable while it is typed, because the Owner tells it to the user. */
export function TemporaryPasswordField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      label="Kata sandi sementara"
      hint="Minimal 8 karakter. Pengguna harus menggantinya saat masuk."
    >
      <Input
        className="h-11"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </Field>
  );
}

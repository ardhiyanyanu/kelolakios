import {
  type DesignJobSettings,
  designJobSettingsSchema,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { ErrorText, QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { useJobSettings, useSaveJobSettings } from '../hooks/use-design-jobs';

export function Settings() {
  return (
    <QueryContent query={useJobSettings()}>
      {(settings) => <SettingsForm settings={settings} />}
    </QueryContent>
  );
}

function SettingsForm({ settings }: { settings: DesignJobSettings }) {
  const [percent, setPercent] = useState<number | null>(
    settings.downPaymentPercent,
  );
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveJobSettings();
  const canChange = useAccess()('shop', 'write');

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = designJobSettingsSchema.safeParse({
      downPaymentPercent: percent,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data);
  }

  return (
    <form
      onSubmit={submit}
      className="flex max-w-md flex-col gap-4 rounded-xl border p-4"
    >
      <Field
        label="Uang muka (% dari harga)"
        hint="Berlaku untuk pesanan baru. Pesanan yang sudah ada tidak berubah."
      >
        <NumberInput
          value={percent}
          disabled={!canChange}
          onValueChange={(value) => {
            setPercent(value);
            save.reset();
          }}
        />
      </Field>
      <ErrorText error={invalid ?? save.error} />
      {save.isSuccess && <p role="status">Tersimpan.</p>}
      {canChange && (
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      )}
    </form>
  );
}

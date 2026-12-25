import { type ShopDetails, shopDetailsSchema } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAccess } from '@/lib/access';
import { useSaveShopDetails } from '../hooks/use-shop-details';

export function ShopDetailsForm({ details }: { details: ShopDetails }) {
  const [form, setForm] = useState(details);
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveShopDetails();
  const canChange = useAccess()('shop', 'write');

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = shopDetailsSchema.safeParse(form);
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data);
  }

  const text = (key: keyof ShopDetails) => ({
    className: 'h-11',
    disabled: !canChange,
    value: form[key],
    onChange: (event: { currentTarget: { value: string } }) => {
      save.reset();
      setForm({ ...form, [key]: event.currentTarget.value });
    },
  });

  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-4 rounded-xl border bg-card p-4">
      <Field label="Nama toko">
        <Input {...text('name')} />
      </Field>
      <Field label="Alamat">
        <Input {...text('address')} />
      </Field>
      <Field label="Nomor telepon">
        <Input {...text('phone')} inputMode="tel" />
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

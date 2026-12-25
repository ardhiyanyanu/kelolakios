import {
  type Category,
  createServiceSchema,
  optionsKey,
  type Service,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  combinations,
  EMPTY_SERVICE_FORM,
  fromServiceForm,
  type ServiceForm,
  toServiceForm,
} from '../hooks/service-form';
import { useSaveService } from '../hooks/use-price-list';
import { CategorySelect } from './category-select';
import { MachineTable } from './machine-table';
import { MaterialTable } from './material-table';
import { describeOptions } from './option-labels';

/** Without `service`, adds a new one. */
export function ServiceFormDialog({
  service,
  categories,
  onClose,
}: {
  service?: Service;
  categories: Category[];
  onClose: () => void;
}) {
  // Made once, so that sending the form again does not add a second Service.
  const [id] = useState(() => service?.id ?? crypto.randomUUID());
  const [form, setForm] = useState(() =>
    service ? toServiceForm(service) : EMPTY_SERVICE_FORM,
  );
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveService(!service);
  const change = (part: Partial<ServiceForm>) => setForm({ ...form, ...part });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createServiceSchema.safeParse({
      id,
      ...fromServiceForm(form, service?.variants ?? []),
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal
      wide
      title={service ? 'Ubah Layanan' : 'Tambah Layanan'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">
        <Field label="Nama">
          <Input
            className="h-11"
            value={form.name}
            onChange={(event) => change({ name: event.currentTarget.value })}
          />
        </Field>

        <CategorySelect
          categories={categories}
          value={form.categoryId}
          onChange={(categoryId) => change({ categoryId })}
        />

        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-medium">
            Harga tergantung pada
          </legend>
          <div className="flex flex-wrap gap-x-5">
            <Checkbox
              label="Ukuran kertas"
              checked={form.usesPaperSize}
              onChange={(usesPaperSize) => change({ usesPaperSize })}
            />
            <Checkbox
              label="Warna"
              checked={form.usesColour}
              onChange={(usesColour) => change({ usesColour })}
            />
            <Checkbox
              label="Jumlah sisi"
              checked={form.usesSides}
              onChange={(usesSides) => change({ usesSides })}
            />
          </div>
        </fieldset>
        {form.usesPaperSize && (
          <Field label="Ukuran kertas" hint="Pisahkan dengan koma.">
            <Input
              className="h-11"
              value={form.paperSizes}
              onChange={(event) =>
                change({ paperSizes: event.currentTarget.value })
              }
            />
          </Field>
        )}

        <PriceTable form={form} onChange={change} />
        <MaterialTable form={form} onChange={change} />
        <MachineTable form={form} onChange={change} />

        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

function PriceTable({
  form,
  onChange,
}: {
  form: ServiceForm;
  onChange: (part: Partial<ServiceForm>) => void;
}) {
  const { minQuantities, prices } = form;

  function setPrice(key: string, tier: number, price: number | null) {
    const row = minQuantities.map((_, i) => prices[key]?.[i] ?? null);
    row[tier] = price;
    onChange({ prices: { ...prices, [key]: row } });
  }

  function removeTier(tier: number) {
    onChange({
      minQuantities: minQuantities.toSpliced(tier, 1),
      prices: Object.fromEntries(
        Object.entries(prices).map(([key, row]) => [
          key,
          row.toSpliced(tier, 1),
        ]),
      ),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Harga satuan (Rp)</p>
      <p className="text-xs text-muted-foreground">
        Harga berlaku untuk semua lembar begitu jumlahnya tercapai. Kosongkan
        baris yang tidak dijual.
      </p>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              <th className="text-left text-xs font-normal">Mulai jumlah</th>
              {minQuantities.map((minQuantity, tier) => (
                <th key={tier} className="min-w-24">
                  {tier === 0 ? (
                    <span className="block px-2.5 text-right">1</span>
                  ) : (
                    <NumberInput
                      aria-label={`Mulai jumlah, tingkat ${tier + 1}`}
                      value={minQuantity}
                      onValueChange={(value) =>
                        onChange({
                          minQuantities: minQuantities.with(tier, value),
                        })
                      }
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {combinations(form).map((options) => {
              const key = optionsKey(options);
              const label = describeOptions(options) || 'Semua';
              return (
                <tr key={key}>
                  <th className="pr-2 text-left font-normal">{label}</th>
                  {minQuantities.map((_, tier) => (
                    <td key={tier}>
                      <NumberInput
                        aria-label={`Harga ${label}, tingkat ${tier + 1}`}
                        value={prices[key]?.[tier] ?? null}
                        onValueChange={(price) => setPrice(key, tier, price)}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          {minQuantities.length > 1 && (
            <tfoot>
              <tr>
                <td />
                {minQuantities.map((_, tier) => (
                  <td key={tier} className="text-right">
                    {tier > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-11"
                        aria-label={`Hapus tingkat ${tier + 1}`}
                        onClick={() => removeTier(tier)}
                      >
                        Hapus
                      </Button>
                    )}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 self-start"
        onClick={() => onChange({ minQuantities: [...minQuantities, null] })}
      >
        Tambah tingkat jumlah
      </Button>
    </div>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2">
      <input
        type="checkbox"
        className="size-5 accent-primary"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      {label}
    </label>
  );
}

import { calculatePrice, type Service } from '@kelolakios/shared';
import { useState } from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { formatRupiah } from '@/lib/format';
import { OptionPicker } from './option-picker';

/** Shows what a customer pays, without making a Sale. */
export function PricePreview({ services }: { services: Service[] }) {
  const [serviceId, setServiceId] = useState<string>();
  const [variantId, setVariantId] = useState<string>();
  const [quantity, setQuantity] = useState<number | null>(1);

  // Falls back to the first one when the chosen one is gone.
  const service = services.find((s) => s.id === serviceId) ?? services[0];
  const variant =
    service?.variants.find((v) => v.id === variantId) ?? service?.variants[0];
  if (!service || !variant) return null;
  const price =
    quantity !== null && quantity > 0
      ? calculatePrice(variant.tiers, quantity)
      : undefined;

  return (
    <section
      aria-label="Cek harga"
      className="flex flex-col gap-3 rounded-xl border bg-card p-4"
    >
      <h2 className="font-bold">Cek harga</h2>
      <div className="flex flex-wrap gap-2">
        {services.map((s) => (
          <ChoiceButton
            key={s.id}
            chosen={s === service}
            onClick={() => setServiceId(s.id)}
          >
            {s.name}
          </ChoiceButton>
        ))}
      </div>
      <OptionPicker
        variants={service.variants}
        value={variant}
        onChange={(v) => setVariantId(v.id)}
      />
      <div className="w-32">
        <Field label="Jumlah">
          <NumberInput value={quantity} onValueChange={setQuantity} />
        </Field>
      </div>
      {price && (
        <p role="status">
          Harga satuan {formatRupiah(price.unitPrice)}, total{' '}
          <strong className="text-lg">{formatRupiah(price.total)}</strong>
        </p>
      )}
    </section>
  );
}

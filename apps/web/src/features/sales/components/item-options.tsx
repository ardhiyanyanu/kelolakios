import { type RefObject, type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { OptionPicker } from '@/features/price-list';
import { formatRupiah } from '@/lib/format';
import { type Item, type OrderLine, priceLine } from '../hooks/order';

/** Options and quantity of one item. Enter in the quantity submits. */
export function ItemOptions({
  item,
  initial,
  action,
  quantityRef,
  onSubmit,
}: {
  item: Item;
  initial: OrderLine;
  action: string;
  quantityRef?: RefObject<HTMLInputElement | null>;
  onSubmit: (line: OrderLine) => void;
}) {
  const [variantId, setVariantId] = useState(initial.variantId);
  const [quantity, setQuantity] = useState<number | null>(initial.quantity);

  const isValid = quantity !== null && quantity >= 1 && quantity <= 100_000;
  const line = { itemId: item.id, variantId, quantity: isValid ? quantity : 1 };
  const sold = priceLine(item, line);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!isValid || !sold) return;
    onSubmit(line);
    setQuantity(initial.quantity);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {item.kind === 'service' && sold?.variant && (
        <OptionPicker
          variants={item.service.variants}
          value={sold.variant}
          onChange={(variant) => setVariantId(variant.id)}
        />
      )}
      <div className="flex items-end gap-2">
        <div className="w-28">
          <Field label="Jumlah">
            <NumberInput
              ref={quantityRef}
              value={quantity}
              onValueChange={setQuantity}
            />
          </Field>
        </div>
        <Button type="submit" className="h-11 flex-1" disabled={!isValid || !sold}>
          {action} {isValid && sold && formatRupiah(sold.price.total)}
        </Button>
      </div>
      {isValid && sold && (
        <p className="text-sm text-muted-foreground">
          Harga satuan {formatRupiah(sold.price.unitPrice)}
        </p>
      )}
    </form>
  );
}

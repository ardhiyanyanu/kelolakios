import { calculateSaleTotals, type Sale } from '@kelolakios/shared';
import { useState } from 'react';
import {
  addLine,
  changeLine as replaceLine,
  type Item,
  type OrderLine,
  priceLines,
  removeLine,
  toSaleLines,
} from './order';
import { useCreateSale } from './use-sales';

const emptyOrder = () => ({
  /** The ID of the Sale. It stays the same until the Sale is saved. */
  id: crypto.randomUUID(),
  lines: [] as OrderLine[],
  discount: null as number | null,
  discountReason: '',
  cashReceived: null as number | null,
});

/** The order at the counter, from the first line to the saved Sale. */
export function useOrder(items: Item[]) {
  const [order, setOrder] = useState(emptyOrder);
  const [saved, setSaved] = useState<Sale>();
  const create = useCreateSale();

  const lines = priceLines(items, order.lines);
  const discount = order.discount ?? 0;
  const { subtotal, total, change } = calculateSaleTotals(
    lines.map((line) => line.sold?.price.total ?? 0),
    discount,
    order.cashReceived ?? 0,
  );
  const discountIsValid = discount >= 0 && total >= 0;
  const canPay =
    lines.length > 0 &&
    lines.every((line) => line.sold) &&
    discountIsValid &&
    change >= 0 &&
    !create.isPending;

  const setLines = (update: (lines: OrderLine[]) => OrderLine[]) => {
    create.reset();
    setOrder((previous) => ({ ...previous, lines: update(previous.lines) }));
  };

  function pay() {
    if (!canPay) return;
    create.mutate(
      {
        id: order.id,
        lines: toSaleLines(order.lines),
        discount,
        discountReason: discount > 0 ? order.discountReason : '',
        cashReceived: order.cashReceived ?? 0,
        total,
      },
      { onSuccess: setSaved },
    );
  }

  function clear() {
    setOrder(emptyOrder());
    setSaved(undefined);
    create.reset();
  }

  return {
    lines,
    discount: order.discount,
    discountReason: order.discountReason,
    cashReceived: order.cashReceived,
    subtotal,
    total,
    change,
    discountIsValid,
    canPay,
    isPaying: create.isPending,
    error: create.error,
    /** The Sale that was just made. */
    saved,
    add: (line: OrderLine) => setLines((all) => addLine(all, line)),
    changeLine: (key: string, line: OrderLine) =>
      setLines((all) => replaceLine(all, key, line)),
    remove: (key: string) => setLines((all) => removeLine(all, key)),
    setPayment: (
      part: Partial<
        Pick<typeof order, 'discount' | 'discountReason' | 'cashReceived'>
      >,
    ) => setOrder((previous) => ({ ...previous, ...part })),
    pay,
    clear,
  };
}

export type Order = ReturnType<typeof useOrder>;

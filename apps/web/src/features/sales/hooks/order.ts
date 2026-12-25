import {
  calculateGoodsPrice,
  calculatePrice,
  type Category,
  type Goods,
  type Price,
  type PriceList,
  type SaleLineInput,
  type Service,
  type ServiceVariant,
  type StockItem,
} from '@kelolakios/shared';

/** Something that can be sold at the counter. */
export type Item = {
  id: string;
  name: string;
  /** `null`: in none, or in one that is retired. */
  category: Category | null;
} & ({ kind: 'service'; service: Service } | { kind: 'goods'; goods: Goods });

/** A line of the order that is being made. Prices come from the price list. */
export interface OrderLine {
  itemId: string;
  /** Only for a Service. */
  variantId: string | null;
  quantity: number;
}

const MAX_QUANTITY = 100_000;

/** Services first, without retired items. */
export function sellableItems(priceList: PriceList): Item[] {
  const categoryOf = ({ categoryId }: Service | Goods) =>
    priceList.categories.find((c) => c.id === categoryId && !c.retired) ?? null;
  return [
    ...priceList.services
      .filter((service) => !service.retired)
      .map((service): Item => ({
        kind: 'service',
        id: service.id,
        name: service.name,
        category: categoryOf(service),
        service,
      })),
    ...priceList.goods
      .filter((goods) => !goods.retired)
      .map((goods): Item => ({
        kind: 'goods',
        id: goods.id,
        name: goods.name,
        category: categoryOf(goods),
        goods,
      })),
  ];
}

/** Those that have something to sell. `null` is for items without a Category. */
export function usedCategories(
  categories: Category[],
  items: Item[],
): (Category | null)[] {
  const used = categories.filter(({ id }) =>
    items.some((item) => item.category?.id === id),
  );
  // Without any Category there is nothing to choose between.
  const hasOthers = items.some((item) => item.category === null);
  return used.length > 0 && hasOthers ? [...used, null] : used;
}

/** "150 fotokopi" → 150 and the items named like "fotokopi". */
export function search(items: Item[], text: string) {
  const [, digits, words = ''] = /^(?:(\d+)\s+)?(.*)$/.exec(text.trim()) ?? [];
  const wanted = words.toLowerCase();
  const starts = (item: Item) => item.name.toLowerCase().startsWith(wanted);
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(wanted),
  );
  return {
    quantity: Math.min(Math.max(Number(digits ?? 1), 1), MAX_QUANTITY),
    // A name that starts with the text comes before one that contains it.
    matches: [
      ...matches.filter(starts),
      ...matches.filter((item) => !starts(item)),
    ],
  };
}

export function defaultLine(item: Item, quantity: number): OrderLine {
  return {
    itemId: item.id,
    variantId: item.kind === 'service' ? item.service.variants[0]!.id : null,
    quantity,
  };
}

export const lineKey = (line: OrderLine) =>
  `${line.itemId} ${line.variantId ?? ''}`;

/** The same item with the same options joins the line that is there. */
export function addLine(lines: OrderLine[], added: OrderLine): OrderLine[] {
  const at = lines.findIndex((line) => lineKey(line) === lineKey(added));
  if (at === -1) return [...lines, added];
  const quantity = Math.min(lines[at]!.quantity + added.quantity, MAX_QUANTITY);
  return lines.with(at, { ...added, quantity });
}

/** Replaces a line. When it now equals another line, the two are joined. */
export function changeLine(
  lines: OrderLine[],
  key: string,
  changed: OrderLine,
): OrderLine[] {
  const at = lines.findIndex((line) => lineKey(line) === key);
  if (at === -1) return lines;
  const isSame = lineKey(changed) === key;
  return isSame
    ? lines.with(at, changed)
    : addLine(lines.toSpliced(at, 1), changed);
}

export function removeLine(lines: OrderLine[], key: string): OrderLine[] {
  return lines.filter((line) => lineKey(line) !== key);
}

export interface PricedLine {
  key: string;
  line: OrderLine;
  /** `undefined`: no longer for sale. */
  sold?: { item: Item; variant: ServiceVariant | null; price: Price };
}

export function priceLines(items: Item[], lines: OrderLine[]): PricedLine[] {
  return lines.map((line) => {
    const item = items.find((candidate) => candidate.id === line.itemId);
    return { key: lineKey(line), line, sold: item && priceLine(item, line) };
  });
}

export function priceLine(item: Item, line: OrderLine): PricedLine['sold'] {
  if (item.kind === 'goods') {
    return {
      item,
      variant: null,
      price: calculateGoodsPrice(item.goods, line.quantity),
    };
  }
  const variant = item.service.variants.find((v) => v.id === line.variantId);
  return (
    variant && {
      item,
      variant,
      price: calculatePrice(variant.tiers, line.quantity),
    }
  );
}

/** What the order takes from the stock, by item. */
function stockNeeded(lines: PricedLine[]): Map<string, number> {
  const needed = new Map<string, number>();
  const take = (id: string, quantity: number) =>
    needed.set(id, (needed.get(id) ?? 0) + quantity);
  for (const { line, sold } of lines) {
    if (sold?.item.kind === 'goods') take(sold.item.id, line.quantity);
    for (const { materialId, quantity } of sold?.variant?.materials ?? []) {
      take(materialId, quantity * line.quantity);
    }
  }
  return needed;
}

/** Items of which the order takes more than there is. */
export function shortages(lines: PricedLine[], stock: StockItem[]) {
  const needed = stockNeeded(lines);
  return stock.filter(
    (item) => item.started && (needed.get(item.id) ?? -Infinity) > item.quantity,
  );
}

export function toSaleLines(lines: OrderLine[]): SaleLineInput[] {
  return lines.map(({ itemId, variantId, quantity }) =>
    variantId === null
      ? { kind: 'goods', goodsId: itemId, quantity }
      : { kind: 'service', serviceId: itemId, variantId, quantity },
  );
}

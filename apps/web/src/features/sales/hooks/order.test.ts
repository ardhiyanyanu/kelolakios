import type { PriceList } from '@kelolakios/shared';
import { describe, expect, it } from 'vitest';
import {
  addLine,
  changeLine,
  defaultLine,
  lineKey,
  priceLines,
  search,
  sellableItems,
  shortages,
  usedCategories,
} from './order';

const variant = (id: string, paperSize: string, unitPrice: number) => ({
  id,
  paperSize,
  colour: null,
  sides: null,
  materials: [{ materialId: `${paperSize} paper`, quantity: 2 }],
  machine: null,
  tiers: [
    { minQuantity: 1, unitPrice },
    { minQuantity: 100, unitPrice: unitPrice - 50 },
  ],
});
const category = (id: string, retired = false) => ({
  id,
  name: id,
  colour: 'blue' as const,
  icon: 'copy' as const,
  retired,
});
const priceList: PriceList = {
  categories: [category('copies'), category('gone', true), category('unused')],
  services: [
    {
      id: 'copy',
      name: 'Fotokopi',
      retired: false,
      categoryId: 'copies',
      variants: [variant('a4', 'A4', 300), variant('f4', 'F4', 350)],
    },
  ],
  goods: [
    {
      id: 'album',
      name: 'Album foto',
      retired: false,
      categoryId: 'gone',
      price: 20_000,
    },
    {
      id: 'old',
      name: 'Foto lama',
      retired: true,
      categoryId: 'unused',
      price: 1,
    },
  ],
};
const items = sellableItems(priceList);
const copies = (variantId: string, quantity: number) => ({
  itemId: 'copy',
  variantId,
  quantity,
});

describe('quick typing', () => {
  it.each([
    ['150 fotokopi', 150, ['Fotokopi']],
    ['FOTO', 1, ['Fotokopi', 'Album foto']],
    ['0 album', 1, ['Album foto']],
    ['', 1, ['Fotokopi', 'Album foto']],
    ['3 tidak ada', 3, []],
  ])('"%s" is %i of %j', (text, quantity, names) => {
    const found = search(items, text);

    expect(found.quantity).toBe(quantity);
    expect(found.matches.map((item) => item.name)).toEqual(names);
  });
});

it('offers Categories with something to sell, and the rest as others', () => {
  const names = (list: typeof items) =>
    usedCategories(priceList.categories, list).map((c) => c?.name ?? null);

  expect(names(items)).toEqual(['copies', null]);
  expect(names(items.slice(1))).toEqual([]);
});

it('sells the first variant unless another is chosen', () => {
  expect(defaultLine(items[0]!, 2)).toEqual(copies('a4', 2));
});

it('joins the same item with the same options, and the tier follows', () => {
  const lines = addLine([copies('a4', 60), copies('f4', 1)], copies('a4', 40));

  expect(lines).toEqual([copies('a4', 100), copies('f4', 1)]);
  expect(priceLines(items, lines)[0]!.sold!.price).toEqual({
    unitPrice: 250,
    total: 25_000,
  });
});

it('joins two lines when a change makes them the same', () => {
  const lines = [copies('a4', 60), copies('f4', 1)];

  expect(
    changeLine(lines, lineKey(lines[1]!), copies('a4', 5)),
  ).toEqual([copies('a4', 65)]);
  expect(
    changeLine(lines, lineKey(lines[0]!), copies('a4', 5)),
  ).toEqual([copies('a4', 5), copies('f4', 1)]);
});

it('keeps a line that is no longer for sale, without a price', () => {
  const [line] = priceLines(items, [
    { itemId: 'old', variantId: null, quantity: 1 },
  ]);

  expect(line!.sold).toBeUndefined();
});

it('adds up what the lines take before it compares with the stock', () => {
  const paper = (id: string, quantity: number, started = true) => ({
    id: `${id} paper`,
    kind: 'material' as const,
    name: id,
    unit: 'lembar',
    retired: false,
    quantity,
    started,
    lowStockLevel: null,
  });
  // Two sheets for each copy.
  const order = priceLines(items, [copies('a4', 60), copies('f4', 1)]);
  const short = (...stock: ReturnType<typeof paper>[]) =>
    shortages(order, stock).map((item) => item.name);

  expect(short(paper('A4', 120), paper('F4', 1))).toEqual(['F4']);
  // Not counted yet, or not used by this order.
  expect(short(paper('A4', 0, false), paper('A3', -1))).toEqual([]);
});

import { describe, expect, it } from 'vitest';
import {
  calculateGoodsPrice,
  calculatePrice,
  calculateServicePrice,
  saveGoodsSchema,
  saveServiceSchema,
  type ServiceOptions,
  type ServiceVariant,
} from './price-list.js';

// MADE-UP PRICES. Replace them with the shop's real prices (plan V3, step 3.1).
const variant = (
  options: Partial<ServiceOptions>,
  ...tiers: [minQuantity: number, unitPrice: number][]
): ServiceVariant => ({
  id: crypto.randomUUID(),
  paperSize: null,
  colour: null,
  sides: null,
  ...options,
  materials: [],
  machine: null,
  tiers: tiers.map(([minQuantity, unitPrice]) => ({ minQuantity, unitPrice })),
});

const photocopy = {
  variants: [
    variant(
      { paperSize: 'A4', colour: 'black-and-white', sides: 1 },
      [1, 300],
      [100, 250],
      [500, 200],
    ),
    variant(
      { paperSize: 'A4', colour: 'black-and-white', sides: 2 },
      [1, 500],
      [100, 400],
    ),
    variant({ paperSize: 'A3', colour: 'colour', sides: 1 }, [1, 4000]),
  ],
};
const binding = { variants: [variant({}, [1, 5000])] };
const none = { paperSize: null, colour: null, sides: null };

describe('five made-up price examples', () => {
  it('150 photocopies, A4, black-and-white, two sides = Rp60.000', () => {
    expect(
      calculateServicePrice(
        photocopy,
        { paperSize: 'A4', colour: 'black-and-white', sides: 2 },
        150,
      ),
    ).toEqual({ unitPrice: 400, total: 60_000 });
  });

  it('10 photocopies, A4, black-and-white, one side = Rp3.000', () => {
    expect(
      calculateServicePrice(
        photocopy,
        { paperSize: 'A4', colour: 'black-and-white', sides: 1 },
        10,
      ),
    ).toEqual({ unitPrice: 300, total: 3_000 });
  });

  it('3 photocopies, A3, colour, one side = Rp12.000', () => {
    expect(
      calculateServicePrice(
        photocopy,
        { paperSize: 'A3', colour: 'colour', sides: 1 },
        3,
      ),
    ).toEqual({ unitPrice: 4_000, total: 12_000 });
  });

  it('2 bindings, no options = Rp10.000', () => {
    expect(calculateServicePrice(binding, none, 2)).toEqual({
      unitPrice: 5_000,
      total: 10_000,
    });
  });

  it('4 pens = Rp12.000', () => {
    expect(calculateGoodsPrice({ price: 3_000 }, 4)).toEqual({
      unitPrice: 3_000,
      total: 12_000,
    });
  });
});

describe('tier boundaries: the tier price applies to every unit', () => {
  const tiers = photocopy.variants[0]!.tiers;

  it.each([
    [1, 300, 300],
    [99, 300, 29_700],
    [100, 250, 25_000],
    [101, 250, 25_250],
    [499, 250, 124_750],
    [500, 200, 100_000],
    [501, 200, 100_200],
  ])('%i units cost Rp%i each, Rp%i in total', (quantity, unitPrice, total) => {
    expect(calculatePrice(tiers, quantity)).toEqual({ unitPrice, total });
  });

  it('does not depend on the order of the tiers', () => {
    expect(calculatePrice([...tiers].reverse(), 100).unitPrice).toBe(250);
  });
});

it('has no price for options that are not sold', () => {
  expect(
    calculateServicePrice(
      photocopy,
      { paperSize: 'A3', colour: 'colour', sides: 2 },
      1,
    ),
  ).toBeUndefined();
});

it.each([0, -1, 1.5])('refuses the quantity %d', (quantity) => {
  expect(() => calculateGoodsPrice({ price: 100 }, quantity)).toThrow();
});

describe('what can be saved', () => {
  const service = (variants: ServiceVariant[]) =>
    saveServiceSchema.safeParse({ name: 'Fotokopi', retired: false, variants });

  it('accepts the examples', () => {
    expect(service(photocopy.variants).success).toBe(true);
    expect(service(binding.variants).success).toBe(true);
  });

  it.each([
    ['no price', []],
    ['no price for one unit', [variant({}, [10, 100])]],
    ['the same tier twice', [variant({}, [1, 100], [1, 90])]],
    ['the same options twice', [variant({}, [1, 100]), variant({}, [1, 90])]],
    [
      'options that differ in kind',
      [variant({ paperSize: 'A4' }, [1, 100]), variant({ sides: 1 }, [1, 90])],
    ],
  ])('refuses a Service with %s', (_, variants) => {
    expect(service(variants).success).toBe(false);
  });

  it.each([
    ['an empty name', { name: '  ', price: 1000 }],
    ['a negative price', { name: 'Pulpen', price: -1 }],
    ['a price of zero', { name: 'Pulpen', price: 0 }],
    ['part of a rupiah', { name: 'Pulpen', price: 10.5 }],
  ])('refuses Goods with %s', (_, goods) => {
    expect(saveGoodsSchema.safeParse({ ...goods, retired: false }).success).toBe(
      false,
    );
  });
});

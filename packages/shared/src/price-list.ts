import { z } from 'zod';
import {
  idSchema,
  nameSchema,
  positiveRupiahSchema,
  quantitySchema,
} from './common.js';
import { machineClicksSchema } from './machines.js';

/** Grey is not in this list: it marks items without a Category. */
export const categoryColourSchema = z.enum(
  ['blue', 'green', 'orange', 'red', 'violet', 'pink', 'teal'],
  { error: 'Warna harus dipilih.' },
);
export type CategoryColour = z.infer<typeof categoryColourSchema>;

export const categoryIconSchema = z.enum(
  [
    'copy',
    'printer',
    'book',
    'pen',
    'image',
    'palette',
    'scissors',
    'stamp',
    'file',
    'package',
    'gift',
    'shirt',
  ],
  { error: 'Ikon harus dipilih.' },
);
export type CategoryIcon = z.infer<typeof categoryIconSchema>;

/** Groups Services and Goods on the counter screen. It has no other effect. */
export const saveCategorySchema = z.object({
  name: nameSchema,
  colour: categoryColourSchema,
  icon: categoryIconSchema,
  retired: z.boolean(),
});
export type SaveCategory = z.infer<typeof saveCategorySchema>;

export const createCategorySchema = z.object({
  id: idSchema,
  ...saveCategorySchema.shape,
});
export type CreateCategory = z.infer<typeof createCategorySchema>;
export type Category = CreateCategory;

/** `null`: the item is in no Category. */
const categoryIdSchema = idSchema.nullable().default(null);

/** The options of a Service. `null`: the option does not apply. */
export const serviceOptionsSchema = z.object({
  paperSize: z.string().trim().min(1).max(20).nullable(),
  colour: z.enum(['black-and-white', 'colour']).nullable(),
  sides: z.union([z.literal(1), z.literal(2)]).nullable(),
});
export type ServiceOptions = z.infer<typeof serviceOptionsSchema>;

/** From `minQuantity` on, every unit of the line costs `unitPrice`. */
const priceTierSchema = z.object({
  minQuantity: quantitySchema,
  unitPrice: positiveRupiahSchema,
});
export type PriceTier = z.infer<typeof priceTierSchema>;

/** Material that one unit of a Service uses up, such as one A4 sheet. */
const materialUseSchema = z.object({
  materialId: idSchema,
  quantity: z
    .number()
    .int('Jumlah bahan harus bilangan bulat.')
    .min(1, 'Jumlah bahan minimal 1.')
    .max(100, 'Jumlah bahan terlalu besar.'),
});
export type MaterialUse = z.infer<typeof materialUseSchema>;

/** One combination of options that is for sale, with its prices. */
export const serviceVariantSchema = z.object({
  id: idSchema,
  ...serviceOptionsSchema.shape,
  materials: z
    .array(materialUseSchema)
    .max(10)
    .refine(
      (uses) => new Set(uses.map((u) => u.materialId)).size === uses.length,
      { message: 'Ada bahan yang sama pada satu harga.' },
    )
    .default([]),
  /** `null`: work by hand, or on a machine that is not tracked. */
  machine: machineClicksSchema.nullable().default(null),
  tiers: z
    .array(priceTierSchema)
    .min(1, 'Harga harus diisi.')
    .max(20)
    .refine((tiers) => tiers[0]?.minQuantity === 1, {
      message: 'Harga untuk jumlah 1 harus diisi.',
    })
    .refine(
      (tiers) =>
        tiers.every(
          (tier, i) => i === 0 || tier.minQuantity > tiers[i - 1]!.minQuantity,
        ),
      { message: 'Batas jumlah harus berurutan dan tidak boleh sama.' },
    ),
});
export type ServiceVariant = z.infer<typeof serviceVariantSchema>;

export const saveServiceSchema = z.object({
  name: nameSchema,
  retired: z.boolean(),
  categoryId: categoryIdSchema,
  variants: z
    .array(serviceVariantSchema)
    .min(1, 'Isi paling sedikit satu harga.')
    .max(200)
    .refine(
      (variants) => new Set(variants.map(optionsKey)).size === variants.length,
      { message: 'Ada pilihan yang sama.' },
    )
    .refine(
      (variants) => new Set(variants.map(appliedOptions)).size === 1,
      { message: 'Semua harga harus memakai jenis pilihan yang sama.' },
    ),
});
export type SaveService = z.infer<typeof saveServiceSchema>;

export const createServiceSchema = z.object({
  id: idSchema,
  ...saveServiceSchema.shape,
});
export type CreateService = z.infer<typeof createServiceSchema>;

export const saveGoodsSchema = z.object({
  name: nameSchema,
  retired: z.boolean(),
  categoryId: categoryIdSchema,
  price: positiveRupiahSchema,
});
export type SaveGoods = z.infer<typeof saveGoodsSchema>;

export const createGoodsSchema = z.object({
  id: idSchema,
  ...saveGoodsSchema.shape,
});
export type CreateGoods = z.infer<typeof createGoodsSchema>;

export type Service = CreateService;
export type Goods = CreateGoods;

/** Response of GET /price-list. Retired items are included and marked. */
export interface PriceList {
  /** The oldest first. */
  categories: Category[];
  services: Service[];
  goods: Goods[];
}

/** Two sets of options with the same key are the same. */
export function optionsKey(options: ServiceOptions): string {
  return JSON.stringify([options.paperSize, options.colour, options.sides]);
}

function appliedOptions(options: ServiceOptions): string {
  return JSON.stringify([
    options.paperSize !== null,
    options.colour !== null,
    options.sides !== null,
  ]);
}

export interface Price {
  unitPrice: number;
  total: number;
}

/** The tier that `quantity` reaches sets the price of every unit. */
export function calculatePrice(tiers: PriceTier[], quantity: number): Price {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError(`Not a quantity: ${quantity}`);
  }
  const reached = tiers.filter((tier) => tier.minQuantity <= quantity);
  if (reached.length === 0) {
    throw new RangeError(`No price for quantity ${quantity}`);
  }
  const { unitPrice } = reached.reduce((best, tier) =>
    tier.minQuantity > best.minQuantity ? tier : best,
  );
  return { unitPrice, total: unitPrice * quantity };
}

/** `undefined`: the Service is not sold with these options. */
export function calculateServicePrice(
  service: Pick<Service, 'variants'>,
  options: ServiceOptions,
  quantity: number,
): Price | undefined {
  const key = optionsKey(options);
  const variant = service.variants.find((v) => optionsKey(v) === key);
  return variant && calculatePrice(variant.tiers, quantity);
}

export function calculateGoodsPrice(
  goods: Pick<Goods, 'price'>,
  quantity: number,
): Price {
  return calculatePrice([{ minQuantity: 1, unitPrice: goods.price }], quantity);
}

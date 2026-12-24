import {
  optionsKey,
  type SaveService,
  type Service,
  type ServiceOptions,
  type ServiceVariant,
} from '@kelolakios/shared';

/** A table of prices: a row for each combination, a column for each tier. */
export interface ServiceForm {
  name: string;
  retired: boolean;
  usesPaperSize: boolean;
  /** Separated by commas, such as "A4, F4". */
  paperSizes: string;
  usesColour: boolean;
  usesSides: boolean;
  /** The smallest quantity of each tier. The first is always 1. */
  minQuantities: (number | null)[];
  /** By `optionsKey`, then by tier. Empty: not for sale, or no such tier. */
  prices: Record<string, (number | null)[]>;
}

export const EMPTY_SERVICE_FORM: ServiceForm = {
  name: '',
  retired: false,
  usesPaperSize: false,
  paperSizes: 'A4, F4',
  usesColour: false,
  usesSides: false,
  minQuantities: [1],
  prices: {},
};

export function toServiceForm(service: Service): ServiceForm {
  const { variants } = service;
  const minQuantities = [
    ...new Set(variants.flatMap((v) => v.tiers.map((t) => t.minQuantity))),
  ].sort((a, b) => a - b);
  const paperSizes = new Set(variants.map((v) => v.paperSize));

  return {
    name: service.name,
    retired: service.retired,
    usesPaperSize: !paperSizes.has(null),
    paperSizes: paperSizes.has(null)
      ? EMPTY_SERVICE_FORM.paperSizes
      : [...paperSizes].join(', '),
    usesColour: variants.some((v) => v.colour !== null),
    usesSides: variants.some((v) => v.sides !== null),
    minQuantities,
    prices: Object.fromEntries(
      variants.map((v) => [
        optionsKey(v),
        minQuantities.map(
          (min) =>
            v.tiers.find((tier) => tier.minQuantity === min)?.unitPrice ?? null,
        ),
      ]),
    ),
  };
}

/** Every combination of the options that apply. */
export function combinations(form: ServiceForm): ServiceOptions[] {
  const paperSizes = form.usesPaperSize
    ? [
        ...new Set(
          form.paperSizes
            .split(',')
            .map((size) => size.trim())
            .filter(Boolean),
        ),
      ]
    : [null];
  const colours = form.usesColour
    ? (['black-and-white', 'colour'] as const)
    : [null];
  const sides = form.usesSides ? ([1, 2] as const) : [null];

  return paperSizes.flatMap((paperSize) =>
    colours.flatMap((colour) =>
      sides.map((side) => ({ paperSize, colour, sides: side })),
    ),
  );
}

/**
 * A combination keeps the ID it has in `existing`. The result still has to
 * pass `saveServiceSchema`.
 */
export function fromServiceForm(
  form: ServiceForm,
  existing: ServiceVariant[],
): SaveService {
  const ids = new Map(existing.map((v) => [optionsKey(v), v.id]));

  const variants = combinations(form).flatMap((options): ServiceVariant[] => {
    const key = optionsKey(options);
    const tiers = form.minQuantities
      .flatMap((minQuantity, i) => {
        const unitPrice = form.prices[key]?.[i] ?? null;
        // A price without a quantity becomes 0, which the schema refuses.
        return unitPrice === null
          ? []
          : [{ minQuantity: minQuantity ?? 0, unitPrice }];
      })
      .sort((a, b) => a.minQuantity - b.minQuantity);
    return tiers.length === 0
      ? []
      : [{ id: ids.get(key) ?? crypto.randomUUID(), ...options, tiers }];
  });

  return { name: form.name, retired: form.retired, variants };
}

import {
  type MachineClicks,
  optionsKey,
  type SaveService,
  type Service,
  type ServiceOptions,
  type ServiceVariant,
} from '@kelolakios/shared';

/** The number of clicks is empty while it is typed. */
export type MachineUse = Omit<MachineClicks, 'clicks'> & {
  clicks: number | null;
};

/** A table of prices: a row for each combination, a column for each tier. */
export interface ServiceForm {
  name: string;
  retired: boolean;
  categoryId: string | null;
  usesPaperSize: boolean;
  /** Separated by commas, such as "A4, F4". */
  paperSizes: string;
  usesColour: boolean;
  usesSides: boolean;
  /** The smallest quantity of each tier. The first is always 1. */
  minQuantities: (number | null)[];
  /** By `optionsKey`, then by tier. Empty: not for sale, or no such tier. */
  prices: Record<string, (number | null)[]>;
  /** The Material that is used, a column for each. */
  materialIds: string[];
  /** Used by one unit, by `optionsKey`, then by Material. Empty: none. */
  materialUses: Record<string, (number | null)[]>;
  /** What makes one unit, by `optionsKey`. Without a key: no machine. */
  machines: Record<string, MachineUse | null>;
}

export const EMPTY_SERVICE_FORM: ServiceForm = {
  name: '',
  retired: false,
  categoryId: null,
  usesPaperSize: false,
  paperSizes: 'A4, F4',
  usesColour: false,
  usesSides: false,
  minQuantities: [1],
  prices: {},
  materialIds: [],
  materialUses: {},
  machines: {},
};

export function toServiceForm(service: Service): ServiceForm {
  const { variants } = service;
  const minQuantities = [
    ...new Set(variants.flatMap((v) => v.tiers.map((t) => t.minQuantity))),
  ].sort((a, b) => a - b);
  const materialIds = [
    ...new Set(variants.flatMap((v) => v.materials.map((m) => m.materialId))),
  ];
  const paperSizes = new Set(variants.map((v) => v.paperSize));

  return {
    name: service.name,
    retired: service.retired,
    categoryId: service.categoryId,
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
    materialIds,
    materialUses: Object.fromEntries(
      variants.map((v) => [
        optionsKey(v),
        materialIds.map(
          (id) =>
            v.materials.find((use) => use.materialId === id)?.quantity ?? null,
        ),
      ]),
    ),
    machines: Object.fromEntries(
      variants.map((v) => [optionsKey(v), v.machine]),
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
    const materials = form.materialIds.flatMap((materialId, i) => {
      // 0 is a way to write that none is used.
      const quantity = form.materialUses[key]?.[i] || null;
      return quantity === null ? [] : [{ materialId, quantity }];
    });
    const use = form.machines[key];
    // An empty number becomes 0, which the schema refuses.
    const machine = use ? { ...use, clicks: use.clicks ?? 0 } : null;
    return tiers.length === 0
      ? []
      : [
          {
            id: ids.get(key) ?? crypto.randomUUID(),
            ...options,
            materials,
            machine,
            tiers,
          },
        ];
  });

  const { name, retired, categoryId } = form;
  return { name, retired, categoryId, variants };
}

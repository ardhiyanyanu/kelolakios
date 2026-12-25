import {
  type Service,
  saveServiceSchema,
  serviceVariantSchema,
} from '@kelolakios/shared';
import { expect, it } from 'vitest';
import {
  combinations,
  EMPTY_SERVICE_FORM,
  fromServiceForm,
  toServiceForm,
} from './service-form';

const service: Service = {
  id: crypto.randomUUID(),
  name: 'Fotokopi',
  retired: false,
  categoryId: 'copies',
  variants: [
    {
      id: crypto.randomUUID(),
      paperSize: 'A4',
      colour: null,
      sides: 1,
      materials: [{ materialId: 'a4-paper', quantity: 1 }],
      machine: { machineId: 'canon', counter: 'black-and-white', clicks: 1 },
      tiers: [
        { minQuantity: 1, unitPrice: 300 },
        { minQuantity: 100, unitPrice: 250 },
      ],
    },
    {
      id: crypto.randomUUID(),
      paperSize: 'F4',
      colour: null,
      sides: 2,
      materials: [],
      machine: null,
      tiers: [{ minQuantity: 1, unitPrice: 500 }],
    },
  ],
};

it('gives the same Service back when nothing is changed', () => {
  const { id: _, ...expected } = service;

  expect(fromServiceForm(toServiceForm(service), service.variants)).toEqual(
    expected,
  );
});

it('makes every combination of the options that apply', () => {
  const options = combinations({
    ...EMPTY_SERVICE_FORM,
    usesPaperSize: true,
    paperSizes: 'A4, , F4, A4',
    usesColour: true,
  });

  expect(options.map((o) => `${o.paperSize} ${o.colour} ${o.sides}`)).toEqual([
    'A4 black-and-white null',
    'A4 colour null',
    'F4 black-and-white null',
    'F4 colour null',
  ]);
});

it('is refused when a machine has no clicks', () => {
  const form = toServiceForm(service);
  const [key] = Object.keys(form.machines);
  form.machines[key!] = { ...form.machines[key!]!, clicks: null };

  const [first] = fromServiceForm(form, service.variants).variants;

  expect(serviceVariantSchema.shape.machine.safeParse(first!.machine).success).toBe(
    false,
  );
});

it('is refused when a price has no quantity', () => {
  const form = {
    ...toServiceForm(service),
    minQuantities: [1, null],
  };

  const result = saveServiceSchema.safeParse(
    fromServiceForm(form, service.variants),
  );

  expect(result.success).toBe(false);
});

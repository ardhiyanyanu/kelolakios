import { z } from 'zod';
import { idSchema, nameSchema, type VoidInfo } from './common.js';

/** What a machine counts on its display. */
export const counterSchema = z.enum(['black-and-white', 'colour', 'total'], {
  error: 'Penghitung harus dipilih.',
});
export type Counter = z.infer<typeof counterSchema>;

/** One counter for everything, or one each for black-and-white and colour. */
const countingSchema = z.enum(['total', 'by-colour'], {
  error: 'Jenis penghitung harus dipilih.',
});
export type Counting = z.infer<typeof countingSchema>;

export const countersOf = (counting: Counting): Counter[] =>
  counting === 'total' ? ['total'] : ['black-and-white', 'colour'];

export const saveMachineSchema = z.object({
  name: nameSchema,
  /** The usual Material. Wasted sheets are taken from its stock. */
  materialId: z.uuid('Bahan harus dipilih.'),
  retired: z.boolean(),
});
export type SaveMachine = z.infer<typeof saveMachineSchema>;

/** The counters of a machine never change: Services and readings use them. */
export const createMachineSchema = z.object({
  id: idSchema,
  counting: countingSchema,
  ...saveMachineSchema.shape,
});
export type CreateMachine = z.infer<typeof createMachineSchema>;
export type Machine = CreateMachine;

/** The machine that makes one unit of a Service, and the clicks that takes. */
export const machineClicksSchema = z.object({
  machineId: z.uuid('Mesin harus dipilih.'),
  counter: counterSchema,
  clicks: z
    .number('Jumlah klik harus diisi.')
    .int('Jumlah klik harus bilangan bulat.')
    .min(1, 'Jumlah klik minimal 1.')
    .max(100, 'Jumlah klik terlalu besar.'),
});
export type MachineClicks = z.infer<typeof machineClicksSchema>;

export const createReadingSchema = z.object({
  id: idSchema,
  /** The counter started again, so it may be lower than the one before. */
  isReset: z.boolean(),
  values: z
    .array(
      z.object({
        counter: counterSchema,
        value: z
          .number('Angka penghitung harus diisi.')
          .int('Angka penghitung harus bilangan bulat.')
          .min(0, 'Angka penghitung tidak boleh negatif.')
          .max(1_000_000_000, 'Angka penghitung terlalu besar.'),
      }),
    )
    .min(1)
    .max(2)
    .refine(
      (values) => new Set(values.map((v) => v.counter)).size === values.length,
      { message: 'Ada penghitung yang sama.' },
    ),
});
export type CreateReading = z.infer<typeof createReadingSchema>;

export const confirmWasteSchema = z.object({
  id: idSchema,
  sheets: z
    .number('Jumlah lembar harus diisi.')
    .int('Jumlah lembar harus bilangan bulat.')
    .min(0, 'Jumlah lembar tidak boleh negatif.')
    .max(100_000, 'Jumlah lembar terlalu besar.'),
});
export type ConfirmWaste = z.infer<typeof confirmWasteSchema>;

/** Where the clicks since the reading before went. */
export interface ClickUse {
  clicks: number;
  sold: number;
  jobs: number;
  /** Negative when more was sold than the machine counted. */
  waste: number;
}

export interface MeterReading {
  id: string;
  createdAt: string;
  enteredBy: string | null;
  isReset: boolean;
  values: { counter: Counter; value: number }[];
  /**
   * `null`: nothing to compare with. It is the first reading, the counter was
   * reset, or the reading is voided.
   */
  use: (ClickUse & { counters: (ClickUse & { counter: Counter })[] }) | null;
  /** Sheets that were confirmed as wasted. `null`: not confirmed yet. */
  wastedSheets: number | null;
  void: VoidInfo | null;
}

/** One sheet for each wasted click. The Owner can change it. */
export const suggestWastedSheets = (use: ClickUse) => Math.max(use.waste, 0);

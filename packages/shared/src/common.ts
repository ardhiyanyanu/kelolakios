import { z } from 'zod';

// Validation messages reach the user, so they are in Indonesian.
z.config(z.locales.id());

/** The largest amount accepted for one value, so that sums stay exact. */
const MAX_RUPIAH = 1_000_000_000;

export const idSchema = z.uuid();

/** Zero or more whole rupiah. */
export const rupiahSchema = z
  .number()
  .int('Nominal harus bilangan bulat.')
  .min(0, 'Nominal tidak boleh negatif.')
  .max(MAX_RUPIAH, 'Nominal terlalu besar.');

/** A price or amount that cannot be zero. */
export const positiveRupiahSchema = rupiahSchema.min(
  1,
  'Nominal harus lebih dari nol.',
);

export const quantitySchema = z
  .number()
  .int('Jumlah harus bilangan bulat.')
  .min(1, 'Jumlah minimal 1.')
  .max(100_000, 'Jumlah terlalu besar.');

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Nama harus diisi.')
  .max(100, 'Nama terlalu panjang.');

/** Why something is corrected. Required. */
export const reasonSchema = z
  .string()
  .trim()
  .min(1, 'Alasan harus diisi.')
  .max(200, 'Alasan terlalu panjang.');

/** Cancels a wrong record. `id` is the ID of the Void itself. */
export const voidSchema = z.object({ id: idSchema, reason: reasonSchema });
export type VoidInput = z.infer<typeof voidSchema>;

export interface VoidInfo {
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  reason: string;
  createdAt: string;
}

export const noteSchema = z
  .string()
  .trim()
  .max(200, 'Keterangan terlalu panjang.');

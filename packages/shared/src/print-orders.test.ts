import { expect, it } from 'vitest';
import {
  createPrintOrderSchema,
  DEFAULT_PRINT_OPTIONS,
  formatPrintOrderNumber,
  MAX_PRINT_FILE_BYTES,
} from './print-orders.js';

const order = (name: string, size = 1) => ({
  id: crypto.randomUUID(),
  browserId: crypto.randomUUID(),
  customerName: 'Budi',
  phone: '',
  note: '',
  files: [{ id: crypto.randomUUID(), name, size, ...DEFAULT_PRINT_OPTIONS }],
});
const accepts = (...input: Parameters<typeof order>) =>
  createPrintOrderSchema.safeParse(order(...input)).success;

it('accepts only the kinds and sizes of file that the shop prints', () => {
  expect(accepts('Skripsi final.v2.PDF')).toBe(true);
  expect(accepts('foto.jpeg', MAX_PRINT_FILE_BYTES)).toBe(true);
  expect(accepts('foto.jpeg', MAX_PRINT_FILE_BYTES + 1)).toBe(false);
  expect(accepts('kosong.pdf', 0)).toBe(false);
  expect(accepts('virus.exe')).toBe(false);
  expect(accepts('pdf.html')).toBe(false);
});

it('writes a number that is easy to say', () => {
  expect(formatPrintOrderNumber(7)).toBe('A-07');
  expect(formatPrintOrderNumber(123)).toBe('A-123');
});

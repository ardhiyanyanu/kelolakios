import { z } from 'zod';
import { idSchema, nameSchema } from './common.js';

export const MAX_PRINT_FILES = 10;
export const MAX_PRINT_FILE_BYTES = 50 * 1024 * 1024;
/** Orders that may wait at once, from one browser and in one shop. */
export const MAX_WAITING_PER_BROWSER = 3;
export const MAX_WAITING_PER_SHOP = 30;

export const PRINT_FILE_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
] as const;
export type PrintFileExtension = (typeof PRINT_FILE_EXTENSIONS)[number];

/** `undefined`: not a kind of file that the shop accepts. */
export function printFileExtension(
  fileName: string,
): PrintFileExtension | undefined {
  const ending = fileName.toLowerCase().split('.').at(-1);
  return PRINT_FILE_EXTENSIONS.find((extension) => extension === ending);
}

// The first value of each is what a new file starts with.
export const PRINT_COLOURS = ['black-and-white', 'colour'] as const;
export const PRINT_PAPERS = ['plain', 'photo', 'sticker'] as const;
export const PRINT_SIZES = ['A4', 'F4', 'A3'] as const;
export const PRINT_SIDES = [1, 2] as const;

export const printOptionsSchema = z.object({
  colour: z.enum(PRINT_COLOURS),
  paper: z.enum(PRINT_PAPERS),
  paperSize: z.enum(PRINT_SIZES),
  sides: z.literal(PRINT_SIDES),
  copies: z
    .number('Jumlah rangkap harus diisi.')
    .int('Jumlah rangkap harus bilangan bulat.')
    .min(1, 'Jumlah rangkap minimal 1.')
    .max(1_000, 'Jumlah rangkap terlalu besar.'),
});
export type PrintOptions = z.infer<typeof printOptionsSchema>;

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  colour: PRINT_COLOURS[0],
  paper: PRINT_PAPERS[0],
  paperSize: PRINT_SIZES[0],
  sides: PRINT_SIDES[0],
  copies: 1,
};

export const printFileSchema = z.object({
  id: idSchema,
  name: z
    .string()
    .min(1, 'Nama file kosong.')
    .max(255, 'Nama file terlalu panjang.')
    .refine((name) => printFileExtension(name) !== undefined, {
      message: 'File harus PDF, Word, Excel, PowerPoint, JPG, atau PNG.',
    }),
  /** In bytes. The upload must have exactly this size. */
  size: z
    .number()
    .int()
    .min(1, 'File kosong.')
    .max(MAX_PRINT_FILE_BYTES, 'Ukuran file paling besar 50 MB.'),
  ...printOptionsSchema.shape,
});
export type PrintFile = z.infer<typeof printFileSchema>;

export const createPrintOrderSchema = z.object({
  /** Made at random on the device. Who knows it can follow the order. */
  id: idSchema,
  /** The same for every order from one browser. */
  browserId: idSchema,
  customerName: nameSchema,
  phone: z.string().trim().max(30, 'Nomor telepon terlalu panjang.'),
  note: z.string().trim().max(500, 'Catatan terlalu panjang.'),
  files: z
    .array(printFileSchema)
    .min(1, 'Pilih file yang akan dicetak.')
    .max(MAX_PRINT_FILES, `Paling banyak ${MAX_PRINT_FILES} file.`)
    .refine((files) => new Set(files.map((f) => f.id)).size === files.length, {
      message: 'ID file harus berbeda.',
    }),
});
export type CreatePrintOrder = z.infer<typeof createPrintOrderSchema>;

export const printOrderStatusSchema = z.enum(['waiting', 'taken', 'done']);
export type PrintOrderStatus = z.infer<typeof printOrderStatusSchema>;

export const movePrintOrderSchema = z.object({
  status: printOrderStatusSchema,
});
export type MovePrintOrder = z.infer<typeof movePrintOrderSchema>;

/** 7 → A-07 */
export const formatPrintOrderNumber = (dailyNumber: number) =>
  `A-${String(dailyNumber).padStart(2, '0')}`;

/** Response of GET /customer-orders/shop. */
export interface OrderPageInfo {
  shopName: string;
  /** Orders are accepted only while a Cash Session is open. */
  open: boolean;
}

/** What the customer sees of their order. */
export interface CustomerOrder {
  id: string;
  /** `null` while the files are being uploaded. */
  number: string | null;
  status: PrintOrderStatus | 'uploading';
}

/** One item of the response of GET /print-orders, the oldest first. */
export interface PrintOrderSummary {
  id: string;
  number: string;
  customerName: string;
  status: PrintOrderStatus;
  /** The username. `null` while it waits. */
  takenBy: string | null;
  sentAt: string;
  fileCount: number;
}

/** Only of an order that is taken or done. */
export interface PrintOrder extends PrintOrderSummary {
  phone: string;
  note: string;
  files: PrintFile[];
}

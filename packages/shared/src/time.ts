import { z } from 'zod';

/** A day begins and ends in this time zone. */
export const SHOP_TIME_ZONE = 'Asia/Jakarta';

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHOP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The day at the shop, as YYYY-MM-DD. */
export function shopDay(time: Date | string): string {
  return dayFormat.format(new Date(time));
}

/** Today at the shop. */
export const shopToday = () => shopDay(new Date());

export const daySchema = z.iso.date('Tanggal tidak valid.');

/** The longest period that can be asked for at once, in days. */
const MAX_DAYS = 366;

/** From the first day up to and including the last. */
export const dayRangeSchema = z
  .object({ from: daySchema, to: daySchema })
  .refine(({ from, to }) => from <= to, {
    message: 'Tanggal akhir harus setelah tanggal awal.',
  })
  .refine(
    ({ from, to }) =>
      (Date.parse(to) - Date.parse(from)) / 86_400_000 < MAX_DAYS,
    { message: 'Rentang tanggal paling lama satu tahun.' },
  );
export type DayRange = z.infer<typeof dayRangeSchema>;

/** Every day of the range, in order. */
export function daysOf({ from, to }: DayRange): string[] {
  const days: string[] = [];
  for (let at = Date.parse(from); at <= Date.parse(to); at += 86_400_000) {
    days.push(new Date(at).toISOString().slice(0, 10));
  }
  return days;
}

export const timeSchema = z.iso.datetime();

/** Such as 2026-12. */
export const monthSchema = z
  .string()
  .regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Bulan tidak valid.');

/** The first day of a month, moved by a number of months. */
function firstDay(month: string, move: number): Date {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year!, number! - 1 + move, 1));
}

/** The month that is `move` months later, or earlier when negative. */
export const moveMonth = (month: string, move: number) =>
  firstDay(month, move).toISOString().slice(0, 7);

/** From the first day of one month to the last day of another. */
export function daysOfMonths(first: string, last: string): DayRange {
  const end = new Date(firstDay(last, 1).getTime() - 86_400_000);
  return { from: `${first}-01`, to: end.toISOString().slice(0, 10) };
}

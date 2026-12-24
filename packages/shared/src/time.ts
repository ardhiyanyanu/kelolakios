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

export const daySchema = z.iso.date();
export const timeSchema = z.iso.datetime();

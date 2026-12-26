import { SHOP_TIME_ZONE } from '@kelolakios/shared';

const number = new Intl.NumberFormat('id-ID');

/** 48000 → 48.000 */
export const formatNumber = (value: number) => number.format(value);

/** 48000 → Rp48.000 */
export const formatRupiah = (value: number) =>
  `${value < 0 ? '-' : ''}Rp${number.format(Math.abs(value))}`;

/** In kB or MB, such as 1,5 MB. */
export function formatFileSize(bytes: number): string {
  const kilobytes = bytes / 1024;
  return kilobytes < 1000
    ? `${number.format(Math.ceil(kilobytes))} kB`
    : `${decimal.format(kilobytes / 1024)} MB`;
}
const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

const dayFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** 2026-12-24 → Kamis, 24 Desember 2026 */
export const formatDay = (day: string) => dayFormat.format(new Date(day));

const monthFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

/** 2026-12 → Desember 2026 */
export const formatMonth = (month: string) =>
  monthFormat.format(new Date(`${month}-01`));

const percentFormat = new Intl.NumberFormat('id-ID', {
  style: 'percent',
  maximumFractionDigits: 1,
});

/** 0.045 → 4,5% */
export const formatPercent = (part: number) => percentFormat.format(part);

const timeFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: SHOP_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

/** The time of day at the shop, such as 14.05. */
export const formatTime = (time: string) => timeFormat.format(new Date(time));

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: SHOP_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Such as 24/12/2026, 14.05. */
export const formatDateTime = (time: string) =>
  dateTimeFormat.format(new Date(time));

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** 2026-12-24 → 24/12/2026, for tables. */
export const formatDate = (day: string) => dateFormat.format(new Date(day));

import { type AnyColumn, sql } from 'drizzle-orm';
import { bigint, timestamp } from 'drizzle-orm/pg-core';

/** Whole rupiah. Values stay far below 2^53, so a number holds them exactly. */
export const rupiah = (name: string) => bigint(name, { mode: 'number' });

export const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

/** The day of a time in this time zone, as YYYY-MM-DD. */
export const dayIn = (time: AnyColumn, timeZone: string) =>
  sql<string>`to_char(${time} at time zone ${timeZone}, 'YYYY-MM-DD')`;

/** A sum of whole numbers. PostgreSQL returns it as text. */
export const sumOf = (value: AnyColumn) =>
  sql<number>`coalesce(sum(${value}), 0)`.mapWith(Number);

/**
 * In which interval between these times something happened. 1 is from the first
 * time to the second, and so on.
 */
export const intervalIn = (time: AnyColumn, times: Date[]) => {
  const list = times.map((at) => sql`${at.toISOString()}::timestamptz`);
  return sql<number>`width_bucket(${time}, array[${sql.join(list, sql`, `)}])`;
};

import { bigint, timestamp } from 'drizzle-orm/pg-core';

/** Whole rupiah. Values stay far below 2^53, so a number holds them exactly. */
export const rupiah = (name: string) => bigint(name, { mode: 'number' });

export const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

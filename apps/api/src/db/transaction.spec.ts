import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { TransactionRunner } from './transaction.js';

const db = drizzle(process.env.DATABASE_URL!);
const transactions = new TransactionRunner(db);

beforeAll(async () => {
  await db.execute(sql`create table if not exists transaction_spec (n int)`);
});

beforeEach(async () => {
  await db.execute(sql`truncate transaction_spec`);
});

afterAll(async () => {
  await db.execute(sql`drop table transaction_spec`);
  await db.$client.end();
});

async function savedNumbers() {
  const result = await db.execute<{ n: number }>(
    sql`select n from transaction_spec order by n`,
  );
  return result.rows.map((row) => row.n);
}

it('saves every write and returns the result of the work', async () => {
  const result = await transactions.run(async (tx) => {
    await tx.execute(sql`insert into transaction_spec values (1)`);
    await tx.execute(sql`insert into transaction_spec values (2)`);
    return 'done';
  });

  expect(result).toBe('done');
  expect(await savedNumbers()).toEqual([1, 2]);
});

it('saves nothing when the work throws', async () => {
  const work = transactions.run(async (tx) => {
    await tx.execute(sql`insert into transaction_spec values (1)`);
    throw new Error('stop');
  });

  await expect(work).rejects.toThrow('stop');
  expect(await savedNumbers()).toEqual([]);
});

import { randomUUID } from 'node:crypto';
import {
  type DailySalesReport,
  type ExpenseCategory,
  type ProfitLoss,
  shopToday,
} from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { type Api, pen, startApi } from './api.js';

let api: Api;
const today = shopToday();
const daysAgo = (days: number) =>
  new Date(Date.parse(today) - days * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  api = await startApi();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

const report = async <T>(name: string, from: string, to = today): Promise<T> =>
  (await api.a.get(`/reports/${name}?from=${from}&to=${to}`).expect(200)).body;

/**
 * Today: Sales of 30.000 and 12.000, the second one voided. A job paid
 * 100.000 + 50.000 and cancelled, so 50.000 goes back. Electricity 20.000 from
 * the drawer. Yesterday: rent 70.000 from elsewhere. 1.000 is missing.
 */
async function pretendDay() {
  const sessionId = randomUUID();
  await api.a.post('/cash-sessions', { id: sessionId, openingCash: 0 });
  const goods = pen();
  await api.a.post('/price-list/goods', goods).expect(201);
  const sell = async (quantity: number) => {
    const id = randomUUID();
    await api.a
      .post('/sales', {
        id,
        lines: [{ kind: 'goods', goodsId: goods.id, quantity }],
        discount: 0,
        discountReason: '',
        cashReceived: quantity * 3_000,
        total: quantity * 3_000,
      })
      .expect(201);
    return id;
  };
  await sell(10);
  const wrong = await sell(4);
  await api.a
    .post(`/sales/${wrong}/void`, { id: randomUUID(), reason: 'x' })
    .expect(200);

  const job = `/design-jobs/${await newJob()}`;
  for (const amount of [100_000, 50_000]) {
    await api.a.post(`${job}/payments`, { id: randomUUID(), amount });
  }
  await api.a
    .post(`${job}/cancel`, { id: randomUUID(), refund: 50_000 })
    .expect(200);

  const categories: ExpenseCategory[] = (
    await api.a.get('/expenses/categories')
  ).body;
  const spend = (category: string, amount: number, day: string) =>
    api.a
      .post('/expenses', {
        id: randomUUID(),
        categoryId: categories.find(({ name }) => name === category)!.id,
        description: category,
        amount,
        day,
        fromDrawer: day === today,
      })
      .expect(201);
  await spend('Listrik & internet', 20_000, today);
  await spend('Sewa', 70_000, daysAgo(1));

  // 30.000 + 100.000 - 20.000 = 110.000 should be in the drawer.
  await api.a
    .post(`/cash-sessions/${sessionId}/close`, { countedCash: 109_000 })
    .expect(200);
}

async function newJob() {
  const id = randomUUID();
  await api.a.post('/design-jobs', {
    id,
    customerName: 'Budi',
    phone: '0812',
    description: '',
    price: 200_000,
    dueDate: today,
    fileLink: '',
  });
  return id;
}

it('shows the profit and loss of a day', async () => {
  await pretendDay();

  const { total, expensesByCategory } = await report<ProfitLoss>(
    'profit-loss',
    today,
  );

  expect(total).toEqual({
    sales: 42_000,
    saleVoids: 12_000,
    jobPayments: 150_000,
    jobReturns: 50_000,
    income: 130_000,
    expenses: 20_000,
    profit: 110_000,
  });
  expect(expensesByCategory).toEqual([
    { category: 'Listrik & internet', amount: 20_000 },
  ]);
});

it('makes a week the sum of its days', async () => {
  await pretendDay();

  const week = await report<ProfitLoss>('profit-loss', daysAgo(6));

  expect(week.days).toHaveLength(7);
  expect(week.days.map((day) => day.profit)).toEqual([
    0, 0, 0, 0, 0, -70_000, 110_000,
  ]);
  expect(week.total.profit).toBe(40_000);
  expect(week.expensesByCategory.map((c) => c.category)).toEqual([
    'Sewa',
    'Listrik & internet',
  ]);
});

it('shows daily sales with the cash difference', async () => {
  await pretendDay();

  const { days, total } = await report<DailySalesReport>(
    'daily-sales',
    daysAgo(1),
  );

  expect(days.map((day) => day.cashDifference)).toEqual([null, -1_000]);
  expect(total).toMatchObject({ saleCount: 2, cashDifference: -1_000 });
});

it('counts a Void on the day at the shop, not in UTC', async () => {
  await pretendDay();
  // 18:00 UTC is 01:00 the next day in Jakarta.
  await api.db.execute(
    sql`update sale_voids set created_at = ${`${daysAgo(3)}T18:00:00Z`}`,
  );

  const { days } = await report<ProfitLoss>('profit-loss', daysAgo(3));

  expect(days.map((day) => day.saleVoids)).toEqual([0, 12_000, 0, 0]);
});

it('refuses a range that is reversed or too long', async () => {
  await api.a
    .get(`/reports/profit-loss?from=${today}&to=${daysAgo(1)}`)
    .expect(400);
  await api.a.get(`/reports/profit-loss?from=2020-01-01&to=${today}`).expect(400);
});

it('separates Tenants', async () => {
  await pretendDay();

  const { body } = await api.b.get(
    `/reports/profit-loss?from=${daysAgo(6)}&to=${today}`,
  );

  expect(body.total).toMatchObject({ income: 0, expenses: 0 });
  expect(body.expensesByCategory).toEqual([]);
});

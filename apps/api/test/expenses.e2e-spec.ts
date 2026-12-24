import { randomUUID } from 'node:crypto';
import {
  type Expense,
  type ExpenseCategory,
  shopToday,
} from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, startApi } from './api.js';

let api: Api;
let categories: ExpenseCategory[];

beforeAll(async () => {
  api = await startApi();
});
beforeEach(async () => {
  await api.reset();
  categories = (await api.a.get('/expenses/categories')).body;
});
afterAll(() => api.stop());

const category = (name: string) => categories.find((c) => c.name === name)!;
const electricity = (change = {}) => ({
  id: randomUUID(),
  categoryId: category('Listrik & internet').id,
  description: 'Token listrik',
  amount: 40_000,
  day: shopToday(),
  fromDrawer: true,
  ...change,
});
const openSession = () =>
  api.a.post('/cash-sessions', { id: randomUUID(), openingCash: 100_000 });
const expectedCash = async () =>
  (await api.a.get('/cash-sessions/current')).body.session.expectedCash;
const list = async (from = '2026-01-01'): Promise<Expense[]> =>
  (await api.a.get(`/expenses?from=${from}&to=${shopToday()}`)).body;

describe('Expenses', () => {
  it('from the drawer lower its cash, and a Void gives it back', async () => {
    await openSession();
    const expense = electricity();
    const twice = await Promise.all([
      api.a.post('/expenses', expense),
      api.a.post('/expenses', expense),
    ]);
    expect(twice.map((answer) => answer.status)).toEqual([201, 201]);
    expect(await expectedCash()).toBe(60_000);
    await api.a.post('/expenses', { ...expense, amount: 1 }).expect(409);

    const cancel = { id: randomUUID(), reason: 'salah' };
    const path = `/expenses/${expense.id}/void`;
    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, { ...cancel, id: randomUUID() }).expect(409);

    expect(await expectedCash()).toBe(100_000);
    expect(await list(shopToday())).toMatchObject([
      { amount: 40_000, fromDrawer: true, void: { reason: 'salah' } },
    ]);
  });

  it('need no session when paid from elsewhere, also on an earlier day', async () => {
    const expense = electricity({ fromDrawer: false, day: '2026-12-01' });

    await api.a.post('/expenses', expense).expect(201);

    expect(await list('2026-12-01')).toMatchObject([
      { day: '2026-12-01', categoryName: 'Listrik & internet' },
    ]);
  });

  it.each([
    ['the drawer without a session', () => ({}), 409],
    ['a day to come', () => ({ fromDrawer: false, day: '2999-01-01' }), 400],
    [
      'the category of purchases',
      () => ({ fromDrawer: false, categoryId: category('Belanja stok').id }),
      400,
    ],
    ['no description', () => ({ fromDrawer: false, description: ' ' }), 400],
  ])('are refused with %s', async (_, change, status) => {
    await api.a.post('/expenses', electricity(change())).expect(status);
  });
});

describe('categories', () => {
  it('start with a list, made once', async () => {
    await Promise.all([1, 2, 3].map(() => api.b.get('/expenses/categories')));

    const { body } = await api.b.get('/expenses/categories');
    expect(body).toHaveLength(7);
    expect(body[0]).toMatchObject({ name: 'Belanja stok', forPurchases: true });
  });

  it('can be added, renamed and retired', async () => {
    const id = randomUUID();
    await api.a
      .post('/expenses/categories', { id, name: 'Pajak', retired: false })
      .expect(201);
    const path = `/expenses/categories/${id}`;

    await api.a.put(path, { name: 'Sewa', retired: false }).expect(409);
    await api.a.put(path, { name: 'Pajak & izin', retired: true }).expect(200);

    const used = electricity({ categoryId: id, fromDrawer: false });
    await api.a.post('/expenses', used).expect(404);
    await api.a
      .put(`/expenses/categories/${category('Belanja stok').id}`, {
        name: 'Belanja stok',
        retired: true,
      })
      .expect(409);
  });
});

it('separates Tenants', async () => {
  const expense = electricity({ fromDrawer: false });
  await api.a.post('/expenses', expense);
  const { id } = category('Sewa');

  const answers = [
    await api.b.post('/expenses', { ...expense, id: randomUUID() }),
    await api.b.post(`/expenses/${expense.id}/void`, {
      id: randomUUID(),
      reason: 'x',
    }),
    await api.b.put(`/expenses/categories/${id}`, { name: 'x', retired: false }),
  ];

  expect(answers.map((answer) => answer.status)).toEqual([404, 404, 404]);
  const range = `from=${shopToday()}&to=${shopToday()}`;
  expect((await api.b.get(`/expenses?${range}`)).body).toEqual([]);
});

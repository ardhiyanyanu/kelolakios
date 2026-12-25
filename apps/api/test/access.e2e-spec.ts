import { randomUUID } from 'node:crypto';
import {
  ACCESS_MODULES,
  type AccessModule,
  canAccess,
  type Role,
  roleSchema,
} from '@kelolakios/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Api, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
  await api.reset();
});
afterAll(() => api.stop());

const id = randomUUID();
const range = 'from=2026-12-01&to=2026-12-02';

/** The routes of each module. An empty body is refused only after the access check. */
const ROUTES: Record<AccessModule, { read: string[]; write: string[] }> = {
  sales: {
    read: ['/sales?day=2026-12-01'],
    write: ['post /sales', `post /sales/${id}/void`],
  },
  'cash-session': {
    read: ['/cash-sessions', '/cash-sessions/current'],
    write: [
      'post /cash-sessions',
      `post /cash-sessions/${id}/close`,
      'post /cash-sessions/current/entries',
    ],
  },
  'design-jobs': {
    read: ['/design-jobs', '/design-jobs/finished'],
    write: [
      'post /design-jobs',
      `put /design-jobs/${id}`,
      `put /design-jobs/${id}/status`,
      `post /design-jobs/${id}/payments`,
      `post /design-jobs/${id}/payments/${id}/void`,
      `post /design-jobs/${id}/clicks`,
      `post /design-jobs/${id}/clicks/${id}/void`,
      `post /design-jobs/${id}/cancel`,
    ],
  },
  'print-orders': {
    read: [
      '/print-orders',
      `/print-orders/${id}`,
      `/print-orders/${id}/files/${id}`,
    ],
    write: [`put /print-orders/${id}/status`, `post /print-orders/${id}/delete`],
  },
  'price-list': {
    read: ['/price-list'],
    write: [
      'post /price-list/categories',
      `put /price-list/categories/${id}`,
      'post /price-list/goods',
      `put /price-list/goods/${id}`,
      'post /price-list/services',
      `put /price-list/services/${id}`,
    ],
  },
  stock: {
    read: ['/stock', `/stock/items/${id}/movements`],
    write: [
      'post /stock/materials',
      `put /stock/materials/${id}`,
      `put /stock/items/${id}/low-level`,
      `post /stock/items/${id}/start`,
      `post /stock/items/${id}/adjustments`,
      'post /stock/purchases',
      `post /stock/purchases/${id}/void`,
    ],
  },
  machines: {
    read: ['/machines'],
    write: [
      'post /machines',
      `put /machines/${id}`,
      `post /machines/${id}/readings/${id}/waste`,
    ],
  },
  'meter-readings': {
    read: [`/machines/${id}/readings`],
    write: [
      `post /machines/${id}/readings`,
      `post /machines/${id}/readings/${id}/void`,
    ],
  },
  expenses: {
    read: [`/expenses?${range}`, '/expenses/categories'],
    write: [
      'post /expenses',
      `post /expenses/${id}/void`,
      'post /expenses/categories',
      `put /expenses/categories/${id}`,
    ],
  },
  reports: {
    read: [
      `/reports/profit-loss?${range}`,
      `/reports/daily-sales?${range}`,
      '/reports/machines?month=2026-12',
    ],
    write: [],
  },
  shop: {
    read: ['/shop', '/design-jobs/settings'],
    write: ['put /shop', 'put /design-jobs/settings'],
  },
  users: {
    read: ['/users'],
    write: [
      'post /users',
      `put /users/${id}/role`,
      `put /users/${id}/active`,
      `put /users/${id}/password`,
    ],
  },
};

const userOf = (role: Role) => (role === 'owner' ? api.a : api.kasir);

describe.each(roleSchema.options)('as %s', (role) => {
  it.each(ACCESS_MODULES)('%s follows the access table', async (module) => {
    const user = userOf(role);
    for (const path of ROUTES[module].read) {
      const { status } = await user.get(path);
      expect([path, status !== 403]).toEqual([
        path,
        canAccess(role, module, 'read'),
      ]);
    }
    for (const route of ROUTES[module].write) {
      const [method, path] = route.split(' ') as ['post' | 'put', string];
      const { status } = await user[method](path, {});
      expect([route, status !== 403]).toEqual([
        route,
        canAccess(role, module, 'write'),
      ]);
    }
  });
});

it('records who did it', async () => {
  const session = { id: randomUUID(), openingCash: 100_000 };
  await api.kasir.post('/cash-sessions', session).expect(201);
  const goods = { id: randomUUID(), name: 'Pulpen', retired: false, price: 3_000 };
  await api.a.post('/price-list/goods', goods).expect(201);
  const sale = await api.kasir
    .post('/sales', {
      id: randomUUID(),
      lines: [{ kind: 'goods', goodsId: goods.id, quantity: 1 }],
      discount: 0,
      discountReason: '',
      cashReceived: 3_000,
      total: 3_000,
    })
    .expect(201);
  const reason = 'Salah';
  const voided = await api.a
    .post(`/sales/${sale.body.id}/void`, { id: randomUUID(), reason })
    .expect(200);
  expect(voided.body).toMatchObject({
    enteredBy: 'kasir',
    void: { enteredBy: 'a' },
  });

  const { body: history } = await api.a.get(
    `/stock/items/${goods.id}/movements`,
  );
  expect(
    history.movements.map((m: { enteredBy: string }) => m.enteredBy),
  ).toEqual(['a', 'kasir']);

  await api.kasir
    .post('/cash-sessions/current/entries', {
      id: randomUUID(),
      kind: 'cash-in',
      amount: 1_000,
      note: '',
    })
    .expect(204);
  const current = await api.a.get('/cash-sessions/current');
  expect(current.body).toMatchObject({
    session: { openedBy: 'kasir' },
    entries: [{ enteredBy: 'kasir' }],
  });

  const job = {
    id: randomUUID(),
    customerName: 'Budi',
    phone: '0812',
    description: '',
    price: 10_000,
    dueDate: '2026-12-31',
    fileLink: '',
  };
  await api.kasir.post('/design-jobs', job).expect(201);
  const pay = async (amount: number) => {
    const id = randomUUID();
    const path = `/design-jobs/${job.id}/payments`;
    await api.kasir.post(path, { id, amount }).expect(201);
    return `${path}/${id}/void`;
  };
  const voidPath = await pay(2_000);
  await api.a.post(voidPath, { id: randomUUID(), reason }).expect(200);
  await pay(8_000);
  const cancelled = await api.a
    .post(`/design-jobs/${job.id}/cancel`, { id: randomUUID(), refund: 3_000 })
    .expect(200);
  expect(cancelled.body).toMatchObject({
    payments: [
      { enteredBy: 'kasir', void: { enteredBy: 'a' } },
      { enteredBy: 'kasir', void: null },
    ],
    refundedBy: 'a',
  });

  const { body: categories } = await api.a.get('/expenses/categories');
  const expense = await api.a
    .post('/expenses', {
      id: randomUUID(),
      categoryId: categories.find(
        (c: { forPurchases: boolean }) => !c.forPurchases,
      ).id,
      description: 'Listrik',
      amount: 1_000,
      day: '2026-12-01',
      fromDrawer: false,
    })
    .expect(201);
  const expenseVoid = await api.a
    .post(`/expenses/${expense.body.id}/void`, { id: randomUUID(), reason })
    .expect(200);
  expect(expenseVoid.body).toMatchObject({
    enteredBy: 'a',
    void: { enteredBy: 'a' },
  });

  const closed = await api.kasir
    .post(`/cash-sessions/${session.id}/close`, { countedCash: 0 })
    .expect(200);
  expect(closed.body.closed.closedBy).toBe('kasir');
});

import { randomUUID } from 'node:crypto';
import {
  type Expense,
  shopToday,
  type StockItem,
  type StockMovement,
} from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, pen, photocopy, startApi } from './api.js';

let api: Api;
let goods: ReturnType<typeof pen>;
let service: ReturnType<typeof photocopy>;
const paper = () => ({
  id: randomUUID(),
  name: 'Kertas A4',
  unit: 'lembar',
  retired: false,
});
let a4: ReturnType<typeof paper>;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(async () => {
  await api.reset();
  goods = pen();
  service = photocopy();
  a4 = paper();
  service.variants[0]!.materials = [{ materialId: a4.id, quantity: 1 }];
  await api.a.post('/stock/materials', a4).expect(201);
  await api.a.post('/price-list/goods', goods).expect(201);
  await api.a.post('/price-list/services', service).expect(201);
  await start(a4.id, 1_000);
  await start(goods.id, 20);
});
afterAll(() => api.stop());

const start = (itemId: string, quantity: number, id = randomUUID()) =>
  api.a.post(`/stock/items/${itemId}/start`, { id, quantity });
const adjust = (itemId: string, change: number, id = randomUUID()) =>
  api.a.post(`/stock/items/${itemId}/adjustments`, {
    id,
    change,
    reason: 'rusak',
  });
const quantities = async () => {
  const items: StockItem[] = (await api.a.get('/stock')).body;
  const of = (id: string) => items.find((item) => item.id === id)!.quantity;
  return { paper: of(a4.id), pens: of(goods.id) };
};
const history = async (itemId: string): Promise<StockMovement[]> =>
  (await api.a.get(`/stock/items/${itemId}/movements`)).body.movements;
const openSession = () =>
  api.a
    .post('/cash-sessions', { id: randomUUID(), openingCash: 100_000 })
    .expect(201);
const expectedCash = async () =>
  (await api.a.get('/cash-sessions/current')).body.session.expectedCash;

const thisYear = `from=${shopToday().slice(0, 4)}-01-01&to=${shopToday()}`;
const expenses = async (): Promise<Expense[]> =>
  (await api.a.get(`/expenses?${thisYear}`)).body;

/** 100 photocopies at Rp250 and pens at Rp3.000. */
const sale = (pens = 2) => ({
  id: randomUUID(),
  lines: [
    {
      kind: 'service',
      serviceId: service.id,
      variantId: service.variants[0]!.id,
      quantity: 100,
    },
    { kind: 'goods', goodsId: goods.id, quantity: pens },
  ],
  discount: 0,
  discountReason: '',
  cashReceived: 1_000_000,
  total: 25_000 + pens * 3_000,
});

const purchase = (change = {}) => ({
  id: randomUUID(),
  lines: [{ itemId: a4.id, quantity: 500, amount: 30_000 }],
  note: '',
  fromDrawer: false,
  ...change,
});

describe('starting stock and adjustments', () => {
  it('keeps who, when and why', async () => {
    await adjust(a4.id, -10).expect(200);

    expect((await quantities()).paper).toBe(990);
    expect(await history(a4.id)).toMatchObject([
      {
        kind: 'adjustment',
        change: -10,
        reason: 'rusak',
        enteredBy: 'a',
        createdAt: expect.any(String),
      },
      { kind: 'start', change: 1_000 },
    ]);
  });

  it('starts once, at what was counted, after earlier Sales', async () => {
    const map = pen();
    await api.a.post('/price-list/goods', map);
    await adjust(map.id, -5);

    await start(map.id, 95).expect(200);
    await start(map.id, 50).expect(409);

    const items: StockItem[] = (await api.a.get('/stock')).body;
    expect(items.find((item) => item.id === map.id)).toMatchObject({
      quantity: 95,
      started: true,
    });
  });

  it('adjusts once when the same request comes twice at once', async () => {
    const id = randomUUID();

    const answers = await Promise.all([
      adjust(a4.id, -10, id),
      adjust(a4.id, -10, id),
    ]);

    expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
    expect((await quantities()).paper).toBe(990);
  });

  it('needs a reason and a change', async () => {
    const path = `/stock/items/${a4.id}/adjustments`;
    const id = randomUUID();

    await api.a.post(path, { id, change: -1, reason: ' ' }).expect(400);
    await api.a.post(path, { id, change: 0, reason: 'x' }).expect(400);
  });

  it('keeps the low-stock level', async () => {
    const { body } = await api.a
      .put(`/stock/items/${goods.id}/low-level`, { lowStockLevel: 5 })
      .expect(200);

    expect(body).toMatchObject({ kind: 'goods', lowStockLevel: 5 });
  });

  it('pages through the history', async () => {
    for (let i = 0; i < 51; i++) await adjust(a4.id, 1);

    const first = (await api.a.get(`/stock/items/${a4.id}/movements`)).body;
    const last = first.movements.at(-1).seq;
    const next = await api.a.get(
      `/stock/items/${a4.id}/movements?before=${last}`,
    );

    expect(first).toMatchObject({ hasMore: true });
    expect(first.movements).toHaveLength(50);
    expect(next.body).toMatchObject({ hasMore: false });
    expect(next.body.movements).toHaveLength(2);
  });
});

describe('Sales', () => {
  beforeEach(openSession);

  it('take off Goods and Material, and a Void puts them back', async () => {
    const sold = sale();
    await api.a.post('/sales', sold).expect(201);
    await api.a.post('/sales', sold).expect(201);
    expect(await quantities()).toEqual({ paper: 900, pens: 18 });

    // What a Sale used does not change when the Service does.
    service.variants[0]!.materials = [{ materialId: a4.id, quantity: 2 }];
    await api.a.put(`/price-list/services/${service.id}`, service).expect(200);
    const cancel = { id: randomUUID(), reason: 'salah' };
    await api.a.post(`/sales/${sold.id}/void`, cancel).expect(200);
    await api.a.post(`/sales/${sold.id}/void`, cancel).expect(200);

    expect(await quantities()).toEqual({ paper: 1_000, pens: 20 });
    expect((await history(goods.id)).map((m) => m.kind)).toEqual([
      'sale-void',
      'sale',
      'start',
    ]);
  });

  it('may take stock below zero', async () => {
    await api.a.post('/sales', sale(25)).expect(201);

    expect((await quantities()).pens).toBe(-5);
  });
});

describe('purchases', () => {
  it('raise the stock and record an Expense, once', async () => {
    const received = purchase();

    const answers = await Promise.all([
      api.a.post('/stock/purchases', received),
      api.a.post('/stock/purchases', received),
    ]);

    expect(answers.map((answer) => answer.status)).toEqual([201, 201]);
    expect((await quantities()).paper).toBe(1_500);
    const [expense, ...others] = await expenses();
    expect(others).toEqual([]);
    expect(expense).toMatchObject({
      amount: 30_000,
      isPurchase: true,
      categoryName: 'Belanja stok',
      description: 'Kertas A4 500 lembar',
      fromDrawer: false,
    });
  });

  it('cost the sum of their lines', async () => {
    const received = purchase({
      lines: [
        { itemId: a4.id, quantity: 500, amount: 30_000 },
        { itemId: goods.id, quantity: 12, amount: 18_000 },
      ],
    });
    await api.a.post('/stock/purchases', received).expect(201);
    expect((await expenses())[0]).toMatchObject({ amount: 48_000 });
    expect(await quantities()).toEqual({ paper: 1_500, pens: 32 });

    await api.a
      .post(`/stock/purchases/${received.id}/void`, {
        id: randomUUID(),
        reason: 'salah',
      })
      .expect(200);

    expect(await quantities()).toEqual({ paper: 1_000, pens: 20 });
    expect((await expenses())[0]!.void).not.toBeNull();
  });

  it('from the drawer need an open session and lower its cash', async () => {
    const received = purchase({ fromDrawer: true });
    await api.a.post('/stock/purchases', received).expect(409);
    expect((await quantities()).paper).toBe(1_000);

    await openSession();
    await api.a.post('/stock/purchases', received).expect(201);

    expect(await expectedCash()).toBe(70_000);
  });

  it('are reversed as a whole by a Void', async () => {
    await openSession();
    const received = purchase({ fromDrawer: true });
    await api.a.post('/stock/purchases', received);
    const cancel = { id: randomUUID(), reason: 'salah' };
    // Not as an ordinary Expense: the stock would stay.
    await api.a.post(`/expenses/${received.id}/void`, cancel).expect(409);

    const path = `/stock/purchases/${received.id}/void`;
    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, { ...cancel, id: randomUUID() }).expect(409);

    expect((await quantities()).paper).toBe(1_000);
    expect(await expectedCash()).toBe(100_000);
    expect((await expenses())[0]!.void).toMatchObject({ reason: 'salah' });
  });
});

it('separates Tenants', async () => {
  const own = purchase();
  await api.a.post('/stock/purchases', own);
  const id = randomUUID();

  expect((await api.b.get('/stock')).body).toEqual([]);
  const answers = [
    await api.b.get(`/stock/items/${a4.id}/movements`),
    await api.b.post(`/stock/items/${a4.id}/start`, { id, quantity: 1 }),
    await api.b.post(`/stock/items/${a4.id}/adjustments`, {
      id,
      change: 1,
      reason: 'x',
    }),
    await api.b.put(`/stock/items/${a4.id}/low-level`, { lowStockLevel: 1 }),
    await api.b.put(`/stock/materials/${a4.id}`, { ...a4, name: 'Curian' }),
    await api.b.post('/stock/purchases', purchase()),
    await api.b.post(`/stock/purchases/${own.id}/void`, { id, reason: 'x' }),
    // A Service that uses the Material of another Tenant.
    await api.b.post('/price-list/services', {
      ...photocopy(),
      variants: [{ ...service.variants[0]!, id: randomUUID() }],
    }),
    await api.b.post('/stock/materials', a4),
  ];

  expect(answers.map((answer) => answer.status)).toEqual([
    404, 404, 404, 404, 404, 404, 404, 404, 409,
  ]);
  expect((await quantities()).paper).toBe(1_500);
});

import { randomUUID } from 'node:crypto';
import { type CreateSale, type Sale, shopDay } from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, pen, photocopy, startApi } from './api.js';

let api: Api;
let goods: ReturnType<typeof pen>;
let service: ReturnType<typeof photocopy>;
let sessionId: string;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(async () => {
  await api.reset();
  goods = pen();
  service = photocopy();
  await api.a.post('/price-list/goods', goods).expect(201);
  await api.a.post('/price-list/services', service).expect(201);
  sessionId = await openSession();
});
afterAll(() => api.stop());

async function openSession() {
  const id = randomUUID();
  await api.a.post('/cash-sessions', { id, openingCash: 100_000 }).expect(201);
  return id;
}

/** 150 photocopies at Rp250 and 2 pens at Rp3.000 = Rp43.500. */
const sale = (change: Partial<CreateSale> = {}): CreateSale => ({
  id: randomUUID(),
  lines: [
    {
      kind: 'service',
      serviceId: service.id,
      variantId: service.variants[0]!.id,
      quantity: 150,
    },
    { kind: 'goods', goodsId: goods.id, quantity: 2 },
  ],
  discount: 0,
  discountReason: '',
  cashReceived: 50_000,
  total: 43_500,
  ...change,
});

const expectedCash = async () =>
  (await api.a.get('/cash-sessions/current')).body.session?.expectedCash;
const today = async (): Promise<Sale[]> =>
  (await api.a.get(`/sales?day=${shopDay(new Date())}`)).body;

describe('recording a Sale', () => {
  it('prices the lines, gives change and adds the cash', async () => {
    const { body } = await api.a.post('/sales', sale()).expect(201);

    expect(body).toMatchObject({
      number: `${shopDay(new Date()).replaceAll('-', '')}-001`,
      subtotal: 43_500,
      total: 43_500,
      change: 6_500,
      void: null,
      lines: [
        { name: 'Fotokopi', quantity: 150, unitPrice: 250, total: 37_500 },
        { name: 'Pulpen', quantity: 2, unitPrice: 3_000, total: 6_000 },
      ],
    });
    expect(await expectedCash()).toBe(143_500);
  });

  it('is saved once when the same request comes twice at once', async () => {
    const request = sale();

    const answers = await Promise.all([
      api.a.post('/sales', request),
      api.a.post('/sales', request),
    ]);

    expect(answers.map((answer) => answer.status)).toEqual([201, 201]);
    expect(answers[0]!.body).toEqual(answers[1]!.body);
    expect(await today()).toHaveLength(1);
    expect(await expectedCash()).toBe(143_500);
    await api.a.post('/sales', { ...request, cashReceived: 60_000 }).expect(409);
  });

  it('gives Sales made at once different numbers', async () => {
    await Promise.all([1, 2, 3, 4].map(() => api.a.post('/sales', sale())));

    expect((await today()).map((s) => s.number.slice(-3))).toEqual([
      '004',
      '003',
      '002',
      '001',
    ]);
    expect(await expectedCash()).toBe(100_000 + 4 * 43_500);
  });

  it('keeps the old price after the price list changes', async () => {
    await api.a.post('/sales', sale());
    await api.a.put(`/price-list/goods/${goods.id}`, {
      ...goods,
      name: 'Pulpen baru',
      price: 9_000,
    });

    expect((await today())[0]!.lines[1]).toMatchObject({
      name: 'Pulpen',
      unitPrice: 3_000,
    });
    // The counter still shows the old price, so its total is refused.
    await api.a.post('/sales', sale()).expect(409);
  });

  it('subtracts a Discount', async () => {
    const { body } = await api.a
      .post('/sales', sale({ discount: 2_000, total: 41_500 }))
      .expect(201);

    expect(body).toMatchObject({ total: 41_500, change: 8_500 });
    expect(await expectedCash()).toBe(141_500);
  });

  it.each([
    ['a Discount above the subtotal', { discount: 43_501, total: 0 }, 400],
    ['not enough cash', { cashReceived: 43_499 }, 400],
    ['no lines', { lines: [], total: 0 }, 400],
    ['a wrong total', { total: 1 }, 409],
  ])('is refused with %s', async (_, change, status) => {
    await api.a.post('/sales', sale(change)).expect(status);

    expect(await today()).toEqual([]);
    expect(await expectedCash()).toBe(100_000);
  });

  it('is refused for a retired item', async () => {
    await api.a.put(`/price-list/goods/${goods.id}`, {
      ...goods,
      retired: true,
    });

    await api.a.post('/sales', sale()).expect(409);
  });

  it('is refused without an open Cash Session', async () => {
    await api.a.post(`/cash-sessions/${sessionId}/close`, { countedCash: 0 });

    const answer = await api.a.post('/sales', sale()).expect(409);

    expect(answer.body.message).toBe('Sesi kas belum dibuka.');
  });
});

describe('Void', () => {
  const wrong = () => ({ id: randomUUID(), reason: 'Salah jumlah' });

  it('marks the Sale and takes the cash out, once', async () => {
    const { body } = await api.a.post('/sales', sale());
    const request = wrong();

    await api.a.post(`/sales/${body.id}/void`, request).expect(200);
    await api.a.post(`/sales/${body.id}/void`, request).expect(200);
    await api.a.post(`/sales/${body.id}/void`, wrong()).expect(409);

    expect((await today())[0]!.void).toMatchObject({ reason: 'Salah jumlah' });
    expect(await expectedCash()).toBe(100_000);
  });

  it('needs a reason', async () => {
    const { body } = await api.a.post('/sales', sale());

    await api.a
      .post(`/sales/${body.id}/void`, { ...wrong(), reason: ' ' })
      .expect(400);
  });

  it('pays the refund from the open session, not the closed one', async () => {
    const { body } = await api.a.post('/sales', sale());
    await api.a
      .post(`/cash-sessions/${sessionId}/close`, { countedCash: 143_500 })
      .expect(200);
    await api.a.post(`/sales/${body.id}/void`, wrong()).expect(409);
    await openSession();

    await api.a.post(`/sales/${body.id}/void`, wrong()).expect(200);

    expect(await expectedCash()).toBe(56_500);
    const closed = (await api.a.get('/cash-sessions')).body.sessions[0];
    expect(closed).toMatchObject({
      expectedCash: 143_500,
      closed: { difference: 0 },
    });
  });
});

it('separates Tenants', async () => {
  const { body } = await api.a.post('/sales', sale());
  await api.b.post('/cash-sessions', { id: randomUUID(), openingCash: 0 });

  const day = shopDay(new Date());
  expect((await api.b.get(`/sales?day=${day}`)).body).toEqual([]);
  await api.b
    .post(`/sales/${body.id}/void`, { id: randomUUID(), reason: 'x' })
    .expect(404);
  // The price list of Tenant A is not for sale at Tenant B.
  await api.b.post('/sales', sale()).expect(409);
  await api.b.post('/sales', { ...sale(), id: body.id }).expect(409);
});

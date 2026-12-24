import { randomUUID } from 'node:crypto';
import type { DesignJob } from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(async () => {
  await api.reset();
  await openSession();
});
afterAll(() => api.stop());

async function openSession() {
  const id = randomUUID();
  await api.a.post('/cash-sessions', { id, openingCash: 100_000 }).expect(201);
  return id;
}
const expectedCash = async () =>
  (await api.a.get('/cash-sessions/current')).body.session.expectedCash;

const banner = (change = {}) => ({
  id: randomUUID(),
  customerName: 'Budi',
  phone: '0812',
  description: 'Banner 2 x 1 m',
  price: 200_000,
  dueDate: '2026-12-31',
  fileLink: '',
  ...change,
});

/** A saved job of Rp200.000 with these Payments. */
async function job(...payments: number[]) {
  const input = banner();
  await api.a.post('/design-jobs', input).expect(201);
  const path = `/design-jobs/${input.id}`;
  for (const amount of payments) {
    await api.a.post(`${path}/payments`, { id: randomUUID(), amount }).expect(201);
  }
  const { id: _, ...rest } = input;
  return {
    path,
    pay: (amount: number, id = randomUUID()) =>
      api.a.post(`${path}/payments`, { id, amount }),
    move: (status: string) => api.a.put(`${path}/status`, { status }),
    save: (change: object) => api.a.put(path, { ...rest, ...change }),
    cancel: (refund: number, id = randomUUID()) =>
      api.a.post(`${path}/cancel`, { id, refund }),
    get: async () =>
      [
        ...(await unfinished()),
        ...(await api.a.get('/design-jobs/finished')).body.jobs,
      ].find((found: DesignJob) => found.id === input.id)!,
  };
}
const unfinished = async (): Promise<DesignJob[]> =>
  (await api.a.get('/design-jobs')).body;

it('lists unfinished jobs by due date', async () => {
  for (const dueDate of ['2026-12-30', '2026-01-01', '2026-12-29']) {
    await api.a.post('/design-jobs', banner({ dueDate })).expect(201);
  }

  expect((await unfinished()).map((found) => found.dueDate)).toEqual([
    '2026-01-01',
    '2026-12-29',
    '2026-12-30',
  ]);
});

describe('Payments', () => {
  it('are added to the drawer once, up to the price', async () => {
    const { pay, get } = await job();
    const id = randomUUID();

    const twice = await Promise.all([pay(100_000, id), pay(100_000, id)]);
    expect(twice.map((answer) => answer.status)).toEqual([201, 201]);
    await pay(100_001).expect(400);

    expect((await get()).payments).toHaveLength(1);
    expect(await expectedCash()).toBe(200_000);
  });

  it('never exceed the price when they come at once', async () => {
    const { pay } = await job();

    const answers = await Promise.all([pay(150_000), pay(150_000)]);

    const statuses = answers.map((answer) => answer.status);
    expect(statuses.toSorted((x, y) => x - y)).toEqual([201, 400]);
  });

  it('are voided through the open session, and reopen a Completed job', async () => {
    const { move, get, path } = await job(200_000);
    await move('completed').expect(200);
    const [payment] = (await get()).payments;
    const cancel = { id: randomUUID(), reason: 'salah' };
    const voidPath = `${path}/payments/${payment!.id}/void`;

    await api.a.post(voidPath, cancel).expect(200);
    await api.a.post(voidPath, cancel).expect(200);

    expect(await get()).toMatchObject({
      status: 'ready-for-pickup',
      finishedAt: null,
      payments: [{ void: { reason: 'salah' } }],
    });
    expect(await expectedCash()).toBe(100_000);
  });

  it('need an open session', async () => {
    const { pay } = await job();
    const { body } = await api.a.get('/cash-sessions/current');
    await api.a.post(`/cash-sessions/${body.session.id}/close`, {
      countedCash: 0,
    });

    await pay(1_000).expect(409);
  });
});

describe('the status', () => {
  it('leaves Ordered only after the Down Payment', async () => {
    const { move, pay } = await job(50_000);
    await move('designing').expect(409);

    await pay(50_000).expect(201);
    await move('designing').expect(200);
    await move('waiting-for-approval').expect(200);
    await move('designing').expect(200);
    await move('completed').expect(409);

    await pay(100_000).expect(201);
    await move('completed').expect(200);
    await move('production').expect(409);
  });

  it('follows a new price, which is never below what is paid', async () => {
    const { move, save } = await job(100_000);

    await save({ price: 99_999 }).expect(409);
    await save({ price: 300_000 }).expect(200);
    await move('designing').expect(409);
    await save({ price: 200_000 }).expect(200);

    await move('designing').expect(200);
  });

  it('uses the percentage that the Owner set, for new jobs', async () => {
    const before = await job(50_000);
    await api.a.put('/design-jobs/settings', { downPaymentPercent: 25 });
    const after = await job(50_000);

    await before.move('designing').expect(409);
    await after.move('designing').expect(200);
  });
});

describe('cancelling', () => {
  it('keeps the Down Payment', async () => {
    const { cancel, get } = await job(100_000);

    await cancel(0).expect(200);

    expect(await get()).toMatchObject({ status: 'cancelled', refund: 0 });
    expect(await expectedCash()).toBe(200_000);
  });

  it('gives back what is above the Down Payment, once', async () => {
    const { cancel, get, pay } = await job(150_000);
    await cancel(0).expect(409);
    const id = randomUUID();

    await cancel(50_000, id).expect(200);
    await cancel(50_000, id).expect(200);
    await cancel(50_000).expect(409);
    await pay(1_000).expect(409);

    expect(await get()).toMatchObject({ status: 'cancelled', refund: 50_000 });
    expect(await expectedCash()).toBe(200_000);
  });
});

it('separates Tenants', async () => {
  const { path, get } = await job(100_000);
  await api.b.post('/cash-sessions', { id: randomUUID(), openingCash: 0 });
  const [payment] = (await get()).payments;
  const id = randomUUID();
  const { id: _, ...input } = banner();

  expect((await api.b.get('/design-jobs')).body).toEqual([]);
  const answers = [
    await api.b.put(path, input),
    await api.b.put(`${path}/status`, { status: 'designing' }),
    await api.b.post(`${path}/payments`, { id, amount: 1 }),
    await api.b.post(`${path}/payments/${payment!.id}/void`, {
      id,
      reason: 'x',
    }),
    await api.b.post(`${path}/cancel`, { id, refund: 0 }),
  ];

  expect(answers.map((answer) => answer.status)).toEqual([
    404, 404, 404, 404, 404,
  ]);
});

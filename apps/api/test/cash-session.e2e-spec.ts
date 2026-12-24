import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { type Api, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

async function open(openingCash = 100_000, user = api.a) {
  const id = randomUUID();
  await user.post('/cash-sessions', { id, openingCash }).expect(201);
  return id;
}

const entry = (kind: 'cash-in' | 'cash-out', amount: number) => ({
  id: randomUUID(),
  kind,
  amount,
  note: '',
});

it('shows Rp5.000 missing when Rp95.000 of Rp100.000 is counted', async () => {
  const id = await open();

  const { body } = await api.a
    .post(`/cash-sessions/${id}/close`, { countedCash: 95_000 })
    .expect(200);

  expect(body).toMatchObject({
    expectedCash: 100_000,
    closed: { countedCash: 95_000, difference: -5_000 },
  });
  expect((await api.a.get('/cash-sessions/current')).body.session).toBeNull();
});

it('refuses a second session while one is open', async () => {
  await open();

  await api.a
    .post('/cash-sessions', { id: randomUUID(), openingCash: 0 })
    .expect(409);
});

it('opens one session when two requests come at once', async () => {
  const same = { id: randomUUID(), openingCash: 1 };
  const twice = await Promise.all([
    api.a.post('/cash-sessions', same),
    api.a.post('/cash-sessions', same),
  ]);
  expect(twice.map((answer) => answer.status)).toEqual([201, 201]);

  await api.a.post(`/cash-sessions/${same.id}/close`, { countedCash: 1 });
  const different = await Promise.all([
    api.a.post('/cash-sessions', { id: randomUUID(), openingCash: 1 }),
    api.a.post('/cash-sessions', { id: randomUUID(), openingCash: 1 }),
  ]);
  const statuses = different.map((answer) => answer.status);
  expect(statuses.toSorted((x, y) => x - y)).toEqual([201, 409]);
});

it('expects Rp130.000 after Rp50.000 in and Rp20.000 out', async () => {
  await open();
  const cashIn = entry('cash-in', 50_000);

  await api.a.post('/cash-sessions/current/entries', cashIn).expect(204);
  await api.a.post('/cash-sessions/current/entries', cashIn).expect(204);
  await api.a
    .post('/cash-sessions/current/entries', entry('cash-out', 20_000))
    .expect(204);

  const { body } = await api.a.get('/cash-sessions/current');
  expect(body.session.expectedCash).toBe(130_000);
  expect(body.entries.map((e: { amount: number }) => e.amount)).toEqual([
    -20_000, 50_000,
  ]);
});

it('never changes a closed session', async () => {
  const id = await open();
  const close = (countedCash: number) =>
    api.a.post(`/cash-sessions/${id}/close`, { countedCash });
  await close(100_000).expect(200);

  await close(100_000).expect(200);
  await close(90_000).expect(409);
  await api.a
    .post('/cash-sessions/current/entries', entry('cash-in', 1))
    .expect(409);
});

it('lists closed sessions, newest first', async () => {
  for (const cash of [1_000, 2_000]) {
    const id = await open(cash);
    await api.a.post(`/cash-sessions/${id}/close`, { countedCash: cash });
  }
  await open(3_000);

  const { body } = await api.a.get('/cash-sessions');

  expect(body.hasMore).toBe(false);
  expect(
    body.sessions.map((s: { openingCash: number }) => s.openingCash),
  ).toEqual([2_000, 1_000]);
  const older = await api.a.get(
    `/cash-sessions?before=${body.sessions[0].openedAt}`,
  );
  expect(older.body.sessions).toHaveLength(1);
});

it('separates Tenants', async () => {
  const id = await open();
  await open(5_000, api.b);

  await api.b
    .post(`/cash-sessions/${id}/close`, { countedCash: 0 })
    .expect(404);
  await api.b.post('/cash-sessions/current/entries', entry('cash-in', 7));

  const a = await api.a.get('/cash-sessions/current');
  const b = await api.b.get('/cash-sessions/current');
  expect(a.body.session.expectedCash).toBe(100_000);
  expect(b.body.session.expectedCash).toBe(5_007);
  expect((await api.b.get('/cash-sessions')).body.sessions).toEqual([]);
});

import { randomUUID } from 'node:crypto';
import type { CreateUser } from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { type Api, PASSWORD, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

const newUser = (change: Partial<CreateUser> = {}): CreateUser => ({
  id: randomUUID(),
  username: 'budi',
  role: 'kasir',
  password: 'sementara',
  ...change,
});
const signIn = (username: string, password: string) =>
  api.send({ Host: 'a.localhost' }, 'post', '/sign-in', { username, password });

it('adds a user, who must change the temporary password', async () => {
  const request = newUser({ username: 'Budi' });

  await api.a.post('/users', request).expect(201);
  const again = await api.a.post('/users', request).expect(201);

  expect(again.body).toEqual({
    id: request.id,
    username: 'budi',
    role: 'kasir',
    active: true,
  });
  const { body } = await signIn('budi', 'sementara').expect(200);
  expect(body).toMatchObject({ role: 'kasir', mustChangePassword: true });
});

it('refuses a username that was ever used, but not in another Tenant', async () => {
  await api.a.put(`/users/${api.idOf('kasir')}/active`, { active: false });

  await api.a.post('/users', newUser({ username: 'kasir' })).expect(409);
  await api.b.post('/users', newUser({ username: 'kasir' })).expect(201);
});

it.each([
  ['a short username', { username: 'ab' }],
  ['a username with a space', { username: 'budi s' }],
  ['a short password', { password: '1234567' }],
])('refuses %s', async (_, change) => {
  await api.a.post('/users', newUser(change)).expect(400);
});

it('ends the sessions of a user who is deactivated', async () => {
  const path = `/users/${api.idOf('kasir')}/active`;
  await api.kasir.get('/me').expect(200);

  await api.a.put(path, { active: false }).expect(204);

  await api.kasir.get('/me').expect(401);
  await signIn('kasir', PASSWORD).expect(401);
  await api.a.put(path, { active: true }).expect(204);
  await api.kasir.get('/me').expect(401);
  await signIn('kasir', PASSWORD).expect(200);
});

it('ends the sessions of a user with a new role or password', async () => {
  const path = `/users/${api.idOf('kasir')}`;

  await api.a.put(`${path}/role`, { role: 'kasir' }).expect(204);
  await api.kasir.get('/me').expect(200);
  await api.a.put(`${path}/role`, { role: 'owner' }).expect(204);
  await api.kasir.get('/me').expect(401);

  await api.a.put(`${path}/password`, { password: 'sementara' }).expect(204);
  await signIn('kasir', PASSWORD).expect(401);
  const { body } = await signIn('kasir', 'sementara').expect(200);
  expect(body).toMatchObject({ role: 'owner', mustChangePassword: true });
});

it('keeps the last active Owner, also when two leave at once', async () => {
  const path = `/users/${api.idOf('a')}`;
  await api.a.put(`${path}/active`, { active: false }).expect(409);
  await api.a.put(`${path}/role`, { role: 'kasir' }).expect(409);

  const other = `/users/${api.idOf('kasir')}`;
  await api.a.put(`${other}/role`, { role: 'owner' }).expect(204);
  const answers = await Promise.all([
    api.a.put(`${path}/active`, { active: false }),
    api.a.put(`${other}/active`, { active: false }),
  ]);

  // The second one is refused, or its sender was signed out already.
  expect(answers.filter((answer) => answer.status === 204)).toHaveLength(1);
});

it('separates Tenants', async () => {
  expect((await api.b.get('/users')).body).toHaveLength(1);
  const path = `/users/${api.idOf('kasir')}`;

  await api.b.put(`${path}/active`, { active: false }).expect(404);
  await api.b.put(`${path}/role`, { role: 'owner' }).expect(404);
  await api.b.put(`${path}/password`, { password: 'sementara' }).expect(404);
  await api.b
    .post('/users', newUser({ id: api.idOf('kasir') }))
    .expect(409);
  await api.kasir.get('/me').expect(200);
});

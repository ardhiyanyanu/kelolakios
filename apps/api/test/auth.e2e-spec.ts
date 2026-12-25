import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { tenants as tenantRows } from '../src/modules/auth/auth.schema.js';
import { TenantsService } from '../src/modules/auth/tenants.service.js';
import { type Api, PASSWORD, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(() => api.reset());
afterEach(() => {
  vi.useRealTimers();
});
afterAll(() => api.stop());

const signIn = (
  username: string,
  password = PASSWORD,
  headers: Record<string, string> = { Host: 'a.localhost:5173' },
) => api.send(headers, 'post', '/sign-in', { username, password });

/** What a browser sends after this sign-in. */
const cookieOf = (answer: { headers: Record<string, unknown> }) =>
  (answer.headers['set-cookie'] as string[])[0]!.split(';')[0]!;

describe('sign-in', () => {
  it('gives a cookie that opens the app, until sign-out', async () => {
    const answer = await signIn(' A ').expect(200);

    const me = {
      id: api.idOf('a'),
      username: 'a',
      role: 'owner',
      tenantName: 'Toko a',
      mustChangePassword: false,
    };
    expect(answer.body).toEqual(me);
    expect((answer.headers['set-cookie'] as unknown as string[])[0]).toMatch(
      /^__Host-sid=.*HttpOnly.*Secure/,
    );
    const headers = { Host: 'a.localhost', Cookie: cookieOf(answer) };
    expect((await api.send(headers, 'get', '/me')).body).toEqual(me);
    await api.send(headers, 'post', '/sign-out').expect(204);
    await api.send(headers, 'get', '/me').expect(401);
  });

  it('is needed for every route', async () => {
    await api.send({ Host: 'a.localhost' }, 'get', '/me').expect(401);
    await api.send({ Host: 'a.localhost' }, 'get', '/sales').expect(401);
  });

  it('says the same for a wrong password and an unknown username', async () => {
    const wrong = await signIn('a', 'salah').expect(401);
    const unknown = await signIn('siapa').expect(401);

    expect(wrong.body.message).toMatch(/^Nama pengguna atau kata sandi salah/);
    expect(unknown.body.message).toBe(wrong.body.message);
  });

  it('is locked for 15 minutes after 5 wrong passwords in a row', async () => {
    for (let i = 0; i < 4; i++) await signIn('a', 'salah').expect(401);
    await signIn('a').expect(200);
    // The right password started the count again.
    for (let i = 0; i < 5; i++) await signIn('a', 'salah').expect(401);

    await signIn('a').expect(401);
    await signIn('kasir').expect(200);
    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + 15 * 60_000 + 1_000,
    });

    await signIn('a', 'salah').expect(401);
    await signIn('a').expect(200);
  });

  it('checks no more than 5 passwords sent at once', async () => {
    const guesses = Array.from({ length: 12 }, () => signIn('a', 'salah'));
    await Promise.all(guesses);

    await signIn('a').expect(401);
  });

  it('is refused when another website sends it', async () => {
    const headers = { Host: 'a.localhost', Origin: 'https://evil.example' };

    await signIn('a', PASSWORD, headers).expect(403);
    await api
      .send({ ...api.a.headers(), ...headers }, 'put', '/shop', {
        name: 'x',
        address: '',
        phone: '',
      })
      .expect(401);
  });

  it('lasts 30 days, renewed while it is used', async () => {
    const day = 24 * 60 * 60_000;
    const start = Date.now();
    const after = (days: number) =>
      vi.useFakeTimers({ toFake: ['Date'], now: start + days * day });

    after(29);
    await api.a.get('/me').expect(200);
    after(58);
    await api.a.get('/me').expect(200);
    after(89);
    await api.a.get('/me').expect(401);
  });
});

describe('the address', () => {
  it('names the shop, or says that there is none', async () => {
    const info = await api.send({ Host: 'b.localhost' }, 'get', '/sign-in');
    expect(info.body).toEqual({ tenantName: 'Toko b' });

    const unknown = { Host: 'c.localhost' };
    const answer = await api.send(unknown, 'get', '/sign-in').expect(404);
    expect(answer.body.message).toMatch(/^Tidak ada toko di alamat ini/);
    await signIn('a', PASSWORD, unknown).expect(404);
  });

  it('lets in only users of its own Tenant', async () => {
    await signIn('a', PASSWORD, { Host: 'b.localhost' }).expect(401);

    const copied = { ...api.a.headers(), Host: 'b.localhost' };
    await api.send(copied, 'get', '/me').expect(401);
    await api.send(copied, 'get', '/shop').expect(401);
    // The session still works where it belongs.
    await api.a.get('/me').expect(200);
  });
});

describe('the scripts', () => {
  it('make a Tenant whose Owner must change the password', async () => {
    const tenants = api.app.get(TenantsService);
    const first = await tenants.create({
      shortName: 'maju',
      shopName: 'Toko Maju',
      ownerUsername: 'owner',
      host: 'maju.localhost',
    });
    const Host = 'maju.localhost';
    const headers = {
      Host,
      Cookie: cookieOf(await signIn('owner', first, { Host }).expect(200)),
    };

    await api.send(headers, 'get', '/me').expect(200);
    await api.send(headers, 'get', '/sales').expect(403);
    await api
      .send(headers, 'put', '/me/password', { password: first })
      .expect(400);
    const changed = await api
      .send(headers, 'put', '/me/password', { password: 'baru sekali' })
      .expect(204);

    headers.Cookie = cookieOf(changed);
    expect((await api.send(headers, 'get', '/me')).body).toMatchObject({
      tenantName: 'Toko Maju',
      mustChangePassword: false,
    });
    expect((await api.send(headers, 'get', '/users')).body).toHaveLength(1);
    await signIn('owner', first, { Host }).expect(401);
    await api
      .send(headers, 'put', '/me/password', { password: 'lagi lagi' })
      .expect(409);
  });

  it('refuse a short name or an address that is taken, and save nothing', async () => {
    const tenants = api.app.get(TenantsService);
    const input = {
      shortName: 'maju',
      shopName: 'Toko Maju',
      ownerUsername: 'owner',
      host: 'a.localhost',
    };

    await expect(tenants.create(input)).rejects.toThrow('already belongs');
    await expect(
      tenants.create({ ...input, shortName: 'a', host: 'x.localhost' }),
    ).rejects.toThrow('already a Tenant');
    const rows = await api.db.select().from(tenantRows);
    expect(rows).toHaveLength(2);
  });

  it('reset the password of an Owner', async () => {
    for (let i = 0; i < 5; i++) await signIn('a', 'salah');

    const reset = await api.app.get(TenantsService).resetOwnerPassword('a');

    expect(reset.username).toBe('a');
    await api.a.get('/me').expect(401);
    const { body } = await signIn('a', reset.password).expect(200);
    expect(body.mustChangePassword).toBe(true);
  });
});

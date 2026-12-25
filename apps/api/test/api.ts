import { randomUUID } from 'node:crypto';
import type { MachineClicks, Role } from '@kelolakios/shared';
import { PasswordHasher, SessionService } from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import {
  tenantHosts,
  tenants,
  users,
} from '../src/modules/auth/auth.schema.js';

/** The real one is slow on purpose. */
export const fastHasher = new PasswordHasher({ logN: 10 });
export const PASSWORD = 'kata sandi 1';

type Method = 'get' | 'post' | 'put';
type TestUser = 'a' | 'b' | 'kasir';

/**
 * The whole API with an empty database, and two Tenants: A and B. Their Owners
 * are `a` and `b`. Tenant A also has a Kasir. All have the same password.
 */
export async function startApi() {
  const db = drizzle(process.env.DATABASE_URL!);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PasswordHasher)
    .useValue(fastHasher)
    .compile();
  const app: INestApplication = module.createNestApplication({ logger: false });
  await app.init();
  const passwordHash = await fastHasher.hash(PASSWORD);
  /** What signs each user in: their address and session cookie. */
  const signedIn = new Map<TestUser, { Host: string; Cookie: string }>();
  const userIds = new Map<TestUser, string>();

  async function addUser(
    tenantId: string,
    host: string,
    username: TestUser,
    role: Role,
  ) {
    const id = randomUUID();
    await db.insert(users).values({
      id,
      tenantId,
      username,
      role,
      passwordHash,
      mustChangePassword: false,
    });
    const { cookie } = await app.get(SessionService).create(id);
    userIds.set(username, id);
    signedIn.set(username, { Host: host, Cookie: cookie.split(';')[0]! });
  }

  async function reset() {
    await db.execute(sql`truncate ${users}, ${tenants} cascade`);
    for (const name of ['a', 'b'] as const) {
      const tenantId = randomUUID();
      const host = `${name}.localhost`;
      await db
        .insert(tenants)
        .values({ id: tenantId, shortName: name, name: `Toko ${name}` });
      await db.insert(tenantHosts).values({ host, tenantId });
      await addUser(tenantId, host, name, 'owner');
      if (name === 'a') await addUser(tenantId, host, 'kasir', 'kasir');
    }
  }

  const send = (
    headers: Record<string, string>,
    method: Method,
    path: string,
    body?: object,
  ) => request(app.getHttpServer())[method](path).set(headers).send(body);

  function as(user: TestUser) {
    const headers = () => signedIn.get(user)!;
    return {
      headers,
      get: (path: string) => send(headers(), 'get', path),
      post: (path: string, body: object) => send(headers(), 'post', path, body),
      put: (path: string, body: object) => send(headers(), 'put', path, body),
    };
  }

  async function stop() {
    await app.close();
    await db.$client.end();
  }

  return {
    a: as('a'),
    b: as('b'),
    kasir: as('kasir'),
    idOf: (user: TestUser) => userIds.get(user)!,
    app,
    db,
    send,
    reset,
    stop,
  };
}

export type Api = Awaited<ReturnType<typeof startApi>>;

export const pen = () => ({
  id: randomUUID(),
  name: 'Pulpen',
  retired: false,
  categoryId: null as string | null,
  price: 3_000,
});

/** Black-and-white A4: Rp300, from 100 on Rp250. Colour A4: Rp1.500. */
export const photocopy = () => ({
  id: randomUUID(),
  name: 'Fotokopi',
  retired: false,
  categoryId: null as string | null,
  variants: [
    {
      id: randomUUID(),
      paperSize: 'A4',
      colour: 'black-and-white',
      sides: null,
      materials: [] as { materialId: string; quantity: number }[],
      machine: null as MachineClicks | null,
      tiers: [
        { minQuantity: 1, unitPrice: 300 },
        { minQuantity: 100, unitPrice: 250 },
      ],
    },
    {
      id: randomUUID(),
      paperSize: 'A4',
      colour: 'colour',
      sides: null,
      materials: [],
      machine: null as MachineClicks | null,
      tiers: [{ minQuantity: 1, unitPrice: 1_500 }],
    },
  ],
});

import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { tenants, users } from '../src/modules/auth/auth.schema.js';
import { ClerkGateway } from '../src/modules/auth/clerk.gateway.js';

/** The whole API with an empty database, and two Tenants: A and B. */
export async function startApi() {
  const db = drizzle(process.env.DATABASE_URL!);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ClerkGateway)
    // In these tests the session token is the Clerk user ID itself.
    .useValue({ verifySessionToken: (token: string) => Promise.resolve(token) })
    .compile();
  const app: INestApplication = module.createNestApplication({ logger: false });
  await app.init();

  async function reset() {
    await db.execute(sql`truncate ${users}, ${tenants} cascade`);
    for (const name of ['a', 'b']) {
      const tenantId = randomUUID();
      await db.insert(tenants).values({ id: tenantId, name });
      await db.insert(users).values({
        id: randomUUID(),
        tenantId,
        email: `${name}@example.com`,
        clerkUserId: name,
      });
    }
  }

  function as(user: 'a' | 'b') {
    const send = (method: 'get' | 'post' | 'put', path: string, body?: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${user}`)
        .send(body);
    return {
      get: (path: string) => send('get', path),
      post: (path: string, body: object) => send('post', path, body),
      put: (path: string, body: object) => send('put', path, body),
    };
  }

  async function stop() {
    await app.close();
    await db.$client.end();
  }

  return { a: as('a'), b: as('b'), db, reset, stop };
}

export type Api = Awaited<ReturnType<typeof startApi>>;

export const pen = () => ({
  id: randomUUID(),
  name: 'Pulpen',
  retired: false,
  price: 3_000,
});

/** Black-and-white A4: Rp300, from 100 on Rp250. Colour A4: Rp1.500. */
export const photocopy = () => ({
  id: randomUUID(),
  name: 'Fotokopi',
  retired: false,
  variants: [
    {
      id: randomUUID(),
      paperSize: 'A4',
      colour: 'black-and-white',
      sides: null,
      materials: [] as { materialId: string; quantity: number }[],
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
      tiers: [{ minQuantity: 1, unitPrice: 1_500 }],
    },
  ],
});

import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { tenants, users } from '../src/modules/auth/auth.schema.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { ClerkGateway } from '../src/modules/auth/clerk.gateway.js';

/** In these tests the session token is the Clerk user ID itself. */
const verifiedEmails = new Map<string, string>();
const fakeClerk: Pick<
  ClerkGateway,
  'verifySessionToken' | 'findVerifiedEmail'
> = {
  verifySessionToken: (token) =>
    token.startsWith('user_')
      ? Promise.resolve(token)
      : Promise.reject(new Error('bad token')),
  findVerifiedEmail: (id) => Promise.resolve(verifiedEmails.get(id)),
};

const db = drizzle(process.env.DATABASE_URL!);
let app: INestApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ClerkGateway)
    .useValue(fakeClerk)
    .compile();
  app = module.createNestApplication({ logger: false });
  await app.init();
});

beforeEach(async () => {
  await db.execute(sql`truncate ${users}, ${tenants} cascade`);
  verifiedEmails.clear();
});

afterAll(async () => {
  await app.close();
  await db.$client.end();
});

function get(path: string, token?: string) {
  const call = request(app.getHttpServer()).get(path);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
}

async function addTenant(name: string, email: string, clerkUserId?: string) {
  const tenantId = randomUUID();
  await db.insert(tenants).values({ id: tenantId, name });
  await db
    .insert(users)
    .values({ id: randomUUID(), tenantId, email, clerkUserId });
}

describe('sign-in', () => {
  it.each(['/me', '/users'])('refuses %s without a session', async (path) => {
    expect((await get(path)).status).toBe(401);
  });

  it('refuses a token that Clerk does not accept', async () => {
    expect((await get('/me', 'forged')).status).toBe(401);
  });

  it('refuses a Clerk account that is not on record', async () => {
    await addTenant('Toko', 'owner@example.com');
    verifiedEmails.set('user_stranger', 'stranger@example.com');

    const response = await get('/me', 'user_stranger');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Akun ini tidak memiliki akses.');
  });

  it('refuses an account without a verified email', async () => {
    await addTenant('Toko', 'owner@example.com');

    expect((await get('/me', 'user_unverified')).status).toBe(403);
  });

  it('lets the seeded Owner in by email, then by Clerk account', async () => {
    await app.get(AuthService).seedOwner(' Owner@Example.com ');
    verifiedEmails.set('user_owner', 'OWNER@example.com');

    const first = await get('/me', 'user_owner');
    verifiedEmails.clear();
    const second = await get('/me', 'user_owner');

    const me = { email: 'owner@example.com', tenantName: 'KelolaKios' };
    expect([first.body, second.body]).toEqual([me, me]);
  });
});

describe('seeding the Owner', () => {
  it('changes nothing when run twice, and moves access on a new email', async () => {
    const auth = app.get(AuthService);
    verifiedEmails.set('user_typo', 'typo@example.com');

    expect(await auth.seedOwner('typo@example.com')).toEqual({
      status: 'created',
    });
    expect(await auth.seedOwner('typo@example.com')).toEqual({
      status: 'unchanged',
    });
    expect((await get('/me', 'user_typo')).status).toBe(200);
    await auth.seedOwner('owner@example.com');

    expect((await get('/me', 'user_typo')).status).toBe(403);
    expect(await db.select().from(tenants)).toHaveLength(1);
    expect(await db.select().from(users)).toHaveLength(1);
  });
});

// Copy this pattern for each new module: two Tenants, and each sees only its own.
describe('Tenant separation', () => {
  beforeEach(async () => {
    await addTenant('Toko A', 'a@example.com', 'user_a');
    await addTenant('Toko B', 'b@example.com', 'user_b');
  });

  it.each([
    ['user_a', 'a@example.com', 'Toko A'],
    ['user_b', 'b@example.com', 'Toko B'],
  ])('shows %s only its own Tenant', async (token, email, tenantName) => {
    expect((await get('/me', token)).body).toEqual({ email, tenantName });
    expect((await get('/users', token)).body).toEqual([
      { id: expect.any(String), email },
    ]);
  });
});

import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';

let app: INestApplication;

async function startApp() {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication({ logger: false });
  await app.init();
}

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

it('reports the database as up', async () => {
  await startApp();

  const response = await request(app.getHttpServer()).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok', database: 'up' });
});

it('reports the database as down', async () => {
  // Nothing listens on port 1.
  vi.stubEnv('DATABASE_URL', 'postgresql://nobody@127.0.0.1:1/none');
  await startApp();

  const response = await request(app.getHttpServer()).get('/health');

  expect(response.status).toBe(503);
  expect(response.body).toEqual({ status: 'error', database: 'down' });
});

it('reports the database as down when it accepts connections but never answers', async () => {
  const silent = createServer().listen(0, '127.0.0.1');
  await once(silent, 'listening');
  const { port } = silent.address() as AddressInfo;
  vi.stubEnv('DATABASE_URL', `postgresql://nobody@127.0.0.1:${port}/none`);
  await startApp();

  const response = await request(app.getHttpServer()).get('/health');
  silent.close();

  expect(response.status).toBe(503);
}, 10_000);

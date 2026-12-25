import { randomUUID } from 'node:crypto';
import { connect, type AddressInfo } from 'node:net';
import type { PrintOrderSummary } from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileStorageService } from '../src/modules/print-orders/file-storage.service.js';
import { printOrders } from '../src/modules/print-orders/print-orders.schema.js';
import {
  fileKey,
  PrintOrdersService,
} from '../src/modules/print-orders/print-orders.service.js';
import { type Api, startApi } from './api.js';

let api: Api;
let storage: FileStorageService;

beforeAll(async () => {
  api = await startApi();
  storage = api.app.get(FileStorageService);
});
beforeEach(async () => {
  await api.reset();
  await openShop('a');
});
afterAll(() => api.stop());

async function openShop(user: 'a' | 'b') {
  const id = randomUUID();
  await api[user].post('/cash-sessions', { id, openingCash: 0 }).expect(201);
  return id;
}

/** A customer: only an address, without a cookie. */
const customer = (method: 'get' | 'post', path: string, body?: object) =>
  api.send({ Host: 'a.localhost' }, method, `/customer-orders${path}`, body);

const PDF = Buffer.from('%PDF-1.7 isi berkas');
/** Larger than what is read first, so that it arrives in parts. */
const PHOTO = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff]),
  Buffer.alloc(3_000_000, 7),
]);

const file = (name: string, content: Buffer, change = {}) => ({
  id: randomUUID(),
  name,
  size: content.length,
  colour: 'black-and-white',
  paper: 'plain',
  paperSize: 'A4',
  sides: 1,
  copies: 1,
  ...change,
});
const input = (change = {}) => ({
  id: randomUUID(),
  browserId: randomUUID(),
  customerName: 'Budi',
  phone: '',
  note: '',
  files: [file('tugas.pdf', PDF)],
  ...change,
});

const upload = (orderId: string, fileId: string, content: Buffer) =>
  request(api.app.getHttpServer())
    .put(`/customer-orders/${orderId}/files/${fileId}`)
    .set({ Host: 'a.localhost', 'Content-Type': 'application/octet-stream' })
    .send(content);

/** Creates an order and uploads its one PDF, without sending it. */
async function uploaded(change = {}) {
  const order = input(change);
  await customer('post', '', order).expect(201);
  await upload(order.id, order.files[0]!.id, PDF).expect(204);
  return { ...order, fileId: order.files[0]!.id };
}
async function sent(change = {}) {
  const order = await uploaded(change);
  const { body } = await customer('post', `/${order.id}/send`).expect(200);
  return { ...order, number: body.number as string };
}
const move = (id: string, status: string, user: 'a' | 'b' | 'kasir' = 'a') =>
  api[user].put(`/print-orders/${id}/status`, { status });
const list = async (): Promise<PrintOrderSummary[]> =>
  (await api.a.get('/print-orders').expect(200)).body;
const stored = async (key: string) => {
  const content = await storage.get(key);
  content?.resume();
  return content !== undefined;
};
const keyOf = async (order: { id: string; fileId: string }) => {
  const [row] = await api.db.select().from(printOrders);
  return fileKey(row!.tenantId, order.id, order.fileId);
};

it('takes files from a customer to the operator', async () => {
  const pdf = file("Skripsi (final) 'é.pdf", PDF, { copies: 3, sides: 2 });
  const photo = file('foto.jpg', PHOTO, { colour: 'colour', paper: 'photo' });
  const order = input({ note: 'Jilid', phone: '0812', files: [pdf, photo] });

  const created = await customer('post', '', order).expect(201);
  expect(created.body).toMatchObject({ number: null, status: 'uploading' });
  await upload(order.id, pdf.id, PDF).expect(204);
  await customer('post', `/${order.id}/send`).expect(409);
  expect(await list()).toEqual([]);
  await upload(order.id, photo.id, PHOTO).expect(204);
  const answer = await customer('post', `/${order.id}/send`).expect(200);
  expect(answer.body).toEqual({
    id: order.id,
    number: 'A-01',
    status: 'waiting',
  });

  expect(await list()).toMatchObject([
    { number: 'A-01', customerName: 'Budi', takenBy: null, fileCount: 2 },
  ]);
  await api.a.get(`/print-orders/${order.id}`).expect(409);
  const path = `/print-orders/${order.id}/files`;
  await api.a.get(`${path}/${pdf.id}`).expect(409);

  await move(order.id, 'taken', 'kasir').expect(204);
  const { body } = await api.a.get(`/print-orders/${order.id}`).expect(200);
  expect(body).toMatchObject({
    status: 'taken',
    takenBy: 'kasir',
    note: 'Jilid',
    phone: '0812',
    files: [pdf, photo],
  });
  const download = await api.a.get(`${path}/${photo.id}`).expect(200);
  expect(PHOTO.equals(download.body as Buffer)).toBe(true);
  const named = await api.a.get(`${path}/${pdf.id}`).expect(200);
  expect(named.headers['content-disposition']).toBe(
    "attachment; filename*=UTF-8''Skripsi%20%28final%29%20%27%C3%A9.pdf",
  );

  await move(order.id, 'done').expect(204);
  expect((await customer('get', `/${order.id}`)).body.status).toBe('done');
});

it('creates and sends an order once', async () => {
  const order = input();
  const create = () => customer('post', '', order);
  const twice = await Promise.all([create(), create()]);
  expect(twice.map((answer) => answer.status)).toEqual([201, 201]);
  await upload(order.id, order.files[0]!.id, PDF).expect(204);
  const send = () => customer('post', `/${order.id}/send`);

  const answers = await Promise.all([send(), send()]);

  expect(answers.map((answer) => answer.body.number)).toEqual(['A-01', 'A-01']);
  await create().expect(201);
  expect(await list()).toHaveLength(1);
  await upload(order.id, order.files[0]!.id, PDF).expect(409);
});

it('never gives a number twice on one day', async () => {
  const first = await sent();
  await api.a.post(`/print-orders/${first.id}/delete`, {}).expect(204);

  expect((await sent()).number).toBe('A-02');
});

describe('a file', () => {
  it('is refused when it is not what it says', async () => {
    const order = input();
    await customer('post', '', order).expect(201);
    const { id } = order.files[0]!;
    const page = Buffer.from('<html>'.padEnd(PDF.length));

    expect((await upload(order.id, id, page).expect(400)).body.message).toMatch(
      /tugas\.pdf rusak/,
    );
    await upload(order.id, id, Buffer.concat([PDF, PDF])).expect(400);
    await upload(order.id, randomUUID(), PDF).expect(404);

    await customer('post', '', input({ files: [file('a.exe', PDF)] })).expect(
      400,
    );
    await customer('post', '', input({ files: [] })).expect(400);
  });

  it('is not kept when the connection breaks', async () => {
    const order = input({ files: [file('foto.jpg', PHOTO)] });
    await customer('post', '', order).expect(201);
    const fileId = order.files[0]!.id;
    const server = api.app.getHttpServer();
    if (!server.listening) await new Promise<void>((r) => server.listen(0, r));
    const socket = connect((server.address() as AddressInfo).port);
    socket.write(
      `PUT /customer-orders/${order.id}/files/${fileId} HTTP/1.1\r\n` +
        `Host: a.localhost\r\nContent-Length: ${PHOTO.length}\r\n\r\n`,
    );
    const put = vi.spyOn(storage, 'put');
    await new Promise((done) => socket.write(PHOTO.subarray(0, 500_000), done));
    await vi.waitFor(() => expect(put).toHaveBeenCalled());

    socket.destroy();

    await expect(put.mock.results[0]!.value).rejects.toThrow();
    put.mockRestore();
    await customer('post', `/${order.id}/send`).expect(409);
    // The customer can try again.
    await upload(order.id, fileId, PHOTO).expect(204);
    await customer('post', `/${order.id}/send`).expect(200);
  });
});

describe('orders are refused', () => {
  it('while no Cash Session is open', async () => {
    const order = await uploaded();
    expect((await customer('get', '/shop')).body).toEqual({
      shopName: 'Toko a',
      open: true,
    });
    const { body } = await api.a.get('/cash-sessions/current');
    await api.a
      .post(`/cash-sessions/${body.session.id}/close`, { countedCash: 0 })
      .expect(200);

    expect((await customer('get', '/shop')).body.open).toBe(false);
    await customer('post', `/${order.id}/send`).expect(409);
    await customer('post', '', input()).expect(409);
  });

  it('when three of one browser wait, also when sent at once', async () => {
    const browserId = randomUUID();
    const orders = await Promise.all(
      Array.from({ length: 4 }, () => uploaded({ browserId })),
    );

    const answers = await Promise.all(
      orders.map(({ id }) => customer('post', `/${id}/send`)),
    );

    expect(answers.map((a) => a.status).toSorted((x, y) => x - y)).toEqual([
      200, 200, 200, 409,
    ]);
    await customer('post', '', input({ browserId })).expect(409);
    await move((await list())[0]!.id, 'taken').expect(204);
    await customer('post', '', input({ browserId })).expect(201);
  });

  it('when thirty wait in the shop', async () => {
    const tenantId = (await keyOf(await uploaded())).split('/')[0]!;
    await api.db.insert(printOrders).values(
      Array.from({ length: 29 }, () => ({
        id: randomUUID(),
        browserId: randomUUID(),
        tenantId,
        customerName: 'x',
        phone: '',
        note: '',
        status: 'waiting' as const,
      })),
    );

    const { body } = await customer('post', '', input()).expect(409);
    expect(body.message).toMatch(/penuh/);
  });
});

describe('taking', () => {
  it('gives an order to one user', async () => {
    const { id } = await sent();

    const answers = await Promise.all([
      move(id, 'taken', 'a'),
      move(id, 'taken', 'kasir'),
    ]);

    const statuses = answers.map((answer) => answer.status);
    expect(statuses.toSorted((x, y) => x - y)).toEqual([204, 409]);
    const { takenBy } = (await list())[0]!;
    await move(id, 'taken', takenBy as 'a').expect(204);
  });

  it('can be undone, until it is done', async () => {
    const { id } = await sent();
    await move(id, 'done').expect(409);
    await move(id, 'taken').expect(204);
    await move(id, 'waiting').expect(204);
    expect(await list()).toMatchObject([{ status: 'waiting', takenBy: null }]);
    await move(id, 'taken', 'kasir').expect(204);
    await move(id, 'done').expect(204);

    await move(id, 'taken').expect(409);
    await move(id, 'waiting').expect(409);
    expect(await list()).toMatchObject([{ status: 'done', takenBy: 'kasir' }]);
  });
});

describe('deleting', () => {
  it('removes the files, and tells the customer', async () => {
    const order = await sent();
    const key = await keyOf(order);
    expect(await stored(key)).toBe(true);
    await move(order.id, 'taken').expect(204);

    await api.kasir.post(`/print-orders/${order.id}/delete`, {}).expect(204);
    await api.kasir.post(`/print-orders/${order.id}/delete`, {}).expect(204);

    expect(await stored(key)).toBe(false);
    expect(await list()).toEqual([]);
    const { body } = await customer('get', `/${order.id}`).expect(404);
    expect(body.message).toMatch(/dihapus/);
  });

  it('keeps the order when its files cannot be deleted', async () => {
    const order = await sent();
    const broken = vi
      .spyOn(storage, 'delete')
      .mockRejectedValueOnce(new Error('no answer'));

    await api.a.post(`/print-orders/${order.id}/delete`, {}).expect(500);

    broken.mockRestore();
    expect(await list()).toHaveLength(1);
  });

  it('is possible for the customer until it is taken', async () => {
    const order = await sent();
    const key = await keyOf(order);
    const cancel = () => customer('post', `/${order.id}/cancel`);
    await move(order.id, 'taken').expect(204);
    await cancel().expect(409);
    await move(order.id, 'waiting').expect(204);

    await cancel().expect(204);
    await cancel().expect(204);

    expect(await stored(key)).toBe(false);
    expect(await list()).toEqual([]);
  });

  it('happens by itself after the day, and to unfinished uploads', async () => {
    const service = api.app.get(PrintOrdersService);
    const old = await sent();
    const key = await keyOf(old);
    await move(old.id, 'taken').expect(204);
    await api.db.update(printOrders).set({ day: '2026-01-01' });
    const today = await sent();
    const givenUp = await uploaded();
    await uploaded();
    await api.db
      .update(printOrders)
      .set({ createdAt: sql`now() - interval '61 minutes'` })
      .where(sql`${printOrders.id} in (${today.id}, ${givenUp.id})`);

    await service.deleteOld();

    expect(await stored(key)).toBe(false);
    expect((await list()).map((order) => order.id)).toEqual([today.id]);
    expect(await api.db.$count(printOrders)).toBe(2);
  });
});

it('separates Tenants', async () => {
  const order = await sent();
  await openShop('b');
  await move(order.id, 'taken').expect(204);
  const path = `/print-orders/${order.id}`;
  const elsewhere = (method: 'get' | 'post', rest: string, body?: object) =>
    api.send({ Host: 'b.localhost' }, method, `/customer-orders${rest}`, body);

  expect((await api.b.get('/print-orders')).body).toEqual([]);
  await api.b.get(path).expect(404);
  await api.b.get(`${path}/files/${order.fileId}`).expect(404);
  await move(order.id, 'done', 'b').expect(404);
  await api.b.post(`${path}/delete`, {}).expect(204);
  await elsewhere('get', `/${order.id}`).expect(404);
  await elsewhere('post', `/${order.id}/cancel`).expect(204);
  await elsewhere('post', '', input({ id: order.id })).expect(409);
  expect(await list()).toHaveLength(1);

  // Without signing in, and at an address of no shop.
  await api
    .send({ Host: 'a.localhost' }, 'get', `${path}/files/${order.fileId}`)
    .expect(401);
  await api
    .send({ Host: 'c.localhost' }, 'post', '/customer-orders', input())
    .expect(404);
});

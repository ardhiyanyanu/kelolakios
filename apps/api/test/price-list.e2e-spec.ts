import { randomUUID } from 'node:crypto';
import type { Category } from '@kelolakios/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, pen, photocopy, startApi } from './api.js';

let api: Api;

beforeAll(async () => {
  api = await startApi();
});
beforeEach(() => api.reset());
afterAll(() => api.stop());

describe('Goods', () => {
  it('are added, changed and retired', async () => {
    const goods = pen();
    expect((await api.a.post('/price-list/goods', goods)).status).toBe(201);
    const { id, ...rest } = goods;
    const changed = { ...rest, price: 3_500, retired: true };

    await api.a.put(`/price-list/goods/${id}`, changed).expect(200);

    const { body } = await api.a.get('/price-list');
    expect(body).toMatchObject({ services: [], goods: [{ id, ...changed }] });
  });

  it('are created once when the same request comes twice at once', async () => {
    const goods = pen();

    const answers = await Promise.all([
      api.a.post('/price-list/goods', goods),
      api.a.post('/price-list/goods', goods),
    ]);

    expect(answers.map((answer) => answer.body)).toEqual([goods, goods]);
    expect((await api.a.get('/price-list')).body.goods).toHaveLength(1);
  });

  it.each([
    ['an empty name', { name: ' ' }, 'Nama harus diisi.'],
    ['a negative price', { price: -5 }, 'Nominal'],
  ])('are refused with %s', async (_, change, message) => {
    const answer = await api.a.post('/price-list/goods', {
      ...pen(),
      ...change,
    });

    expect(answer.status).toBe(400);
    expect(answer.body.message).toContain(message);
  });
});

describe('Services', () => {
  it('keep their options, tiers and order', async () => {
    const service = photocopy();

    await api.a.post('/price-list/services', service).expect(201);

    expect((await api.a.get('/price-list')).body.services).toEqual([service]);
  });

  it('can lose a variant and change a price, and other IDs stay', async () => {
    const { id, ...service } = photocopy();
    await api.a.post('/price-list/services', { id, ...service });
    const [first] = service.variants;
    first!.tiers = [{ minQuantity: 1, unitPrice: 350 }];
    const changed = { ...service, variants: [first] };

    await api.a.put(`/price-list/services/${id}`, changed).expect(200);

    expect((await api.a.get('/price-list')).body.services).toEqual([
      { id, ...changed },
    ]);
  });

  it('are created once when the same request comes twice at once', async () => {
    const service = photocopy();

    const answers = await Promise.all([
      api.a.post('/price-list/services', service),
      api.a.post('/price-list/services', service),
    ]);

    expect(answers.map((answer) => answer.body)).toEqual([service, service]);
  });
});

describe('Categories', () => {
  const list = async (user = api.a): Promise<Category[]> =>
    (await user.get('/price-list')).body.categories;
  const banner = () => ({
    id: randomUUID(),
    name: 'Banner',
    colour: 'violet',
    icon: 'image',
    retired: false,
  });

  it('start with four, also when two people look at once', async () => {
    await Promise.all([list(), list()]);

    expect((await list()).map(({ name }) => name).toSorted()).toEqual([
      'Barang',
      'Cetak',
      'Fotokopi',
      'Jilid & Laminating',
    ]);
  });

  it('are added once, after the four, and changed', async () => {
    const category = banner();
    await api.a.post('/price-list/categories', category).expect(201);
    await api.a.post('/price-list/categories', category).expect(201);
    const { id, ...rest } = category;
    const changed = { ...rest, name: 'Spanduk', colour: 'pink', retired: true };

    await api.a.put(`/price-list/categories/${id}`, changed).expect(200);

    const all = await list();
    expect(all).toHaveLength(5);
    expect(all.at(-1)).toEqual({ id, ...changed });
  });

  it('have different names, and a colour and icon of the fixed set', async () => {
    const path = '/price-list/categories';
    const [first] = await list();
    await api.a.post(path, { ...banner(), name: first!.name }).expect(409);
    const { body } = await api.a.post(path, banner()).expect(201);
    await api.a
      .put(`${path}/${body.id}`, { ...body, name: first!.name })
      .expect(409);
    await api.a.post(path, { ...banner(), colour: 'gray' }).expect(400);
    await api.a.post(path, { ...banner(), icon: 'rocket' }).expect(400);
  });

  it('are kept by Services and Goods', async () => {
    const [first, second] = await list();
    const goods = { ...pen(), categoryId: first!.id };
    const service = { ...photocopy(), categoryId: first!.id };
    await api.a.post('/price-list/goods', goods).expect(201);
    await api.a.post('/price-list/services', service).expect(201);
    goods.categoryId = second!.id;
    const uncategorised = { ...service, categoryId: null };
    await api.a.put(`/price-list/goods/${goods.id}`, goods).expect(200);
    await api.a
      .put(`/price-list/services/${service.id}`, uncategorised)
      .expect(200);

    expect((await api.a.get('/price-list')).body).toMatchObject({
      goods: [goods],
      services: [uncategorised],
    });
  });

  it('belong to one Tenant', async () => {
    const [own] = await list();
    const categoryId = own!.id;
    const goods = pen();
    const service = photocopy();
    await api.b.post('/price-list/goods', goods).expect(201);
    await api.b.post('/price-list/services', service).expect(201);

    const answers = [
      await api.b.put(`/price-list/categories/${categoryId}`, banner()),
      await api.b.post('/price-list/goods', { ...pen(), categoryId }),
      await api.b.put(`/price-list/goods/${goods.id}`, { ...goods, categoryId }),
      await api.b.post('/price-list/services', { ...photocopy(), categoryId }),
      await api.b.put(`/price-list/services/${service.id}`, {
        ...service,
        categoryId,
      }),
    ];

    expect(answers.map((answer) => answer.status)).toEqual([
      404, 404, 404, 404, 404,
    ]);
    expect((await list(api.b)).some(({ id }) => id === categoryId)).toBe(false);
  });
});

describe('Tenant separation', () => {
  it('hides the price list and refuses changes to it', async () => {
    const goods = pen();
    const service = photocopy();
    await api.a.post('/price-list/goods', goods);
    await api.a.post('/price-list/services', service);

    expect((await api.b.get('/price-list')).body).toMatchObject({
      services: [],
      goods: [],
    });
    const answers = [
      await api.b.put(`/price-list/goods/${goods.id}`, goods),
      await api.b.put(`/price-list/services/${service.id}`, {
        ...service,
        variants: photocopy().variants,
      }),
      await api.b.post('/price-list/goods', { ...goods, name: 'Curian' }),
      await api.b.post('/price-list/services', service),
      // A new Service that tries to take over variants of Tenant A.
      await api.b.post('/price-list/services', {
        ...service,
        id: randomUUID(),
      }),
    ];
    expect(answers.map((answer) => answer.status)).toEqual([
      404, 404, 409, 409, 409,
    ]);
    expect((await api.a.get('/price-list')).body).toMatchObject({
      services: [service],
      goods: [goods],
    });
  });
});

it('keeps the shop details of each Tenant', async () => {
  const shop = { name: 'Toko A', address: 'Jl. Melati 1', phone: '0812' };

  await api.a.put('/shop', shop).expect(200);

  expect((await api.a.get('/shop')).body).toEqual(shop);
  expect((await api.b.get('/shop')).body.name).toBe('Toko b');
});

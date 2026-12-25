import { randomUUID } from 'node:crypto';
import {
  type DesignJob,
  type MachineReport,
  type MeterReading,
  moveMonth,
  type Sale,
  shopToday,
  type StockItem,
} from '@kelolakios/shared';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Api, pen, photocopy, startApi } from './api.js';

let api: Api;
let copier: {
  id: string;
  name: string;
  counting: string;
  materialId: string;
  retired: boolean;
};
let service: ReturnType<typeof photocopy>;
let goods: ReturnType<typeof pen>;
const today = shopToday();
const month = today.slice(0, 7);

beforeAll(async () => {
  api = await startApi();
});
beforeEach(async () => {
  await api.reset();
  const a4 = randomUUID();
  await api.a
    .post('/stock/materials', {
      id: a4,
      name: 'Kertas A4',
      unit: 'lembar',
      retired: false,
    })
    .expect(201);
  await api.a.post(`/stock/items/${a4}/start`, {
    id: randomUUID(),
    quantity: 1_000,
  });
  copier = {
    id: randomUUID(),
    name: 'Canon',
    counting: 'by-colour',
    materialId: a4,
    retired: false,
  };
  await api.a.post('/machines', copier).expect(201);
  service = photocopy();
  for (const [i, counter] of (['black-and-white', 'colour'] as const).entries()) {
    service.variants[i]!.machine = { machineId: copier.id, counter, clicks: 1 };
    service.variants[i]!.materials = [{ materialId: a4, quantity: 1 }];
  }
  await api.a.post('/price-list/services', service).expect(201);
  goods = pen();
  await api.a.post('/price-list/goods', goods).expect(201);
  await api.a
    .post('/cash-sessions', { id: randomUUID(), openingCash: 0 })
    .expect(201);
});
afterAll(() => api.stop());

const reading = (blackAndWhite: number, colour = 0, change = {}) => ({
  id: randomUUID(),
  isReset: false,
  values: [
    { counter: 'black-and-white', value: blackAndWhite },
    { counter: 'colour', value: colour },
  ],
  ...change,
});
const read = (blackAndWhite: number, colour = 0, change = {}) =>
  api.a.post(
    `/machines/${copier.id}/readings`,
    reading(blackAndWhite, colour, change),
  );
const readings = async (): Promise<MeterReading[]> =>
  (await api.a.get(`/machines/${copier.id}/readings`).expect(200)).body;
const paper = async () =>
  ((await api.a.get('/stock')).body as StockItem[]).find(
    (item) => item.id === copier.materialId,
  )!.quantity;

/** Black-and-white copies: Rp300, from 100 on Rp250. */
async function sell(quantity: number, discount = 0, pens = 0): Promise<Sale> {
  const total =
    quantity * (quantity < 100 ? 300 : 250) + pens * 3_000 - discount;
  const { body } = await api.a
    .post('/sales', {
      id: randomUUID(),
      lines: [
        {
          kind: 'service',
          serviceId: service.id,
          variantId: service.variants[0]!.id,
          quantity,
        },
        ...(pens
          ? [{ kind: 'goods', goodsId: goods.id, quantity: pens }]
          : []),
      ],
      discount,
      discountReason: discount ? 'langganan' : '',
      cashReceived: total,
      total,
    })
    .expect(201);
  return body;
}
const voidSale = (id: string) =>
  api.a
    .post(`/sales/${id}/void`, { id: randomUUID(), reason: 'salah' })
    .expect(200);

describe('machines', () => {
  it('are added once and changed, but keep their counters', async () => {
    await api.a.post('/machines', copier).expect(201);
    await api.a
      .put(`/machines/${copier.id}`, {
        name: 'Canon lama',
        materialId: copier.materialId,
        retired: true,
        counting: 'total',
      })
      .expect(200);

    expect((await api.a.get('/machines')).body).toEqual([
      { ...copier, name: 'Canon lama', retired: true },
    ]);
  });

  it('use a Material, not Goods', async () => {
    await api.a
      .post('/machines', { ...copier, id: randomUUID(), materialId: goods.id })
      .expect(404);
  });
});

describe('Meter Readings', () => {
  it('are entered by Kasir, once', async () => {
    const path = `/machines/${copier.id}/readings`;
    const sent = reading(5_000, 100);

    await api.kasir.post(path, sent).expect(201);
    await api.kasir.post(path, sent).expect(201);
    await api.kasir.post(path, { ...sent, values: reading(1).values }).expect(409);

    expect(await readings()).toMatchObject([
      { enteredBy: 'kasir', values: sent.values, use: null, void: null },
    ]);
  });

  it('need every counter of the machine and no other', async () => {
    const [blackAndWhite] = reading(1).values;
    await read(0, 0, { values: [blackAndWhite] }).expect(400);
    await read(0, 0, { values: [{ counter: 'total', value: 1 }] }).expect(400);
  });

  it('go down only when the counter was reset', async () => {
    await read(5_000, 100).expect(201);
    await read(6_000, 99).expect(409);
    await read(10, 0, { isReset: true }).expect(201);
    await read(30, 5).expect(201);

    const [last, reset] = await readings();
    expect(reset!.use).toBeNull();
    expect(last!.use).toMatchObject({ clicks: 25 });
  });

  it('can be corrected with a Void', async () => {
    await read(5_000).expect(201);
    const { body } = await read(50_000).expect(201);
    const path = `/machines/${copier.id}/readings/${body[0].id}/void`;
    const cancel = { id: randomUUID(), reason: 'salah ketik' };

    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, cancel).expect(200);
    await api.a.post(path, { ...cancel, id: randomUUID() }).expect(409);
    await read(5_010).expect(201);

    const [last, wrong] = await readings();
    expect(wrong!.void).toMatchObject({ reason: 'salah ketik', enteredBy: 'a' });
    expect(last!.use).toMatchObject({ clicks: 10, waste: 10 });
  });
});

describe('a Sale', () => {
  it('keeps the clicks when the setting changes', async () => {
    service.variants[0]!.machine!.clicks = 2;
    await api.a.put(`/price-list/services/${service.id}`, service).expect(200);
    const sold = await sell(10);
    service.variants[0]!.machine = null;
    await api.a.put(`/price-list/services/${service.id}`, service).expect(200);
    await sell(10);

    const { body } = await api.a.get(`/sales?day=${today}`);
    const machines = (body as Sale[]).map((sale) => [
      sale.id === sold.id,
      sale.lines[0]!.machine,
    ]);
    expect(new Map(machines as [boolean, unknown][])).toEqual(
      new Map([
        [
          true,
          { machineId: copier.id, counter: 'black-and-white', clicks: 20 },
        ],
        [false, null],
      ]),
    );
  });
});

it('refuses a counter that the machine does not have', async () => {
  service.variants[0]!.machine!.counter = 'total';
  await api.a.put(`/price-list/services/${service.id}`, service).expect(404);
});

describe('waste', () => {
  /** 100 clicks sold and 5 test pages. */
  async function wasteFive() {
    await read(1_000).expect(201);
    await sell(100);
    await voidSale((await sell(3)).id);
    const { body } = await read(1_108).expect(201);
    return (body as MeterReading[])[0]!;
  }
  const confirm = (readingId: string, sheets: number, id = randomUUID()) =>
    api.a.post(`/machines/${copier.id}/readings/${readingId}/waste`, {
      id,
      sheets,
    });

  it('is what was neither sold nor used for a job', async () => {
    // The 3 clicks of the voided Sale were made, but they are not sold.
    expect((await wasteFive()).use).toMatchObject({
      clicks: 108,
      sold: 100,
      jobs: 0,
      waste: 8,
    });
  });

  it('leaves the stock until it is confirmed, once', async () => {
    const { id } = await wasteFive();
    expect(await paper()).toBe(900);

    const wasteId = randomUUID();
    const answers = await Promise.all([
      confirm(id, 5, wasteId),
      confirm(id, 5, wasteId),
    ]);

    expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
    expect(await paper()).toBe(895);
    expect((await readings())[0]).toMatchObject({ wastedSheets: 5 });
  });

  it('can be corrected, and goes back when the reading is voided', async () => {
    const { id } = await wasteFive();
    await confirm(id, 5).expect(200);
    await confirm(id, 3).expect(200);
    expect(await paper()).toBe(897);

    await api.a
      .post(`/machines/${copier.id}/readings/${id}/void`, {
        id: randomUUID(),
        reason: 'x',
      })
      .expect(200);

    expect(await paper()).toBe(900);
  });

  it('is asked again after the reading before it is voided', async () => {
    await read(500).expect(201);
    const { id } = await wasteFive();
    await confirm(id, 5).expect(200);
    const middle = (await readings())[1]!;

    const { body } = await api.a
      .post(`/machines/${copier.id}/readings/${middle.id}/void`, {
        id: randomUUID(),
        reason: 'x',
      })
      .expect(200);

    expect(body[0]).toMatchObject({ wastedSheets: null, use: { clicks: 608 } });
    expect(await paper()).toBe(900);
  });

  it('needs two readings', async () => {
    const { body } = await read(1_000).expect(201);
    await confirm(body[0].id, 1).expect(409);
  });

  it('leaves out the clicks of Design Jobs, but not voided ones', async () => {
    const jobId = randomUUID();
    await api.a
      .post('/design-jobs', {
        id: jobId,
        customerName: 'Budi',
        phone: '0812',
        description: '',
        price: 10_000,
        dueDate: today,
        fileLink: '',
      })
      .expect(201);
    await read(1_000).expect(201);
    const clicks = (n: number) => ({
      id: randomUUID(),
      machineId: copier.id,
      counter: 'colour',
      clicks: n,
    });
    const path = `/design-jobs/${jobId}/clicks`;
    const right = clicks(7);
    await api.kasir.post(path, right).expect(201);
    await api.kasir.post(path, right).expect(201);
    await api.kasir.post(path, { ...right, clicks: 8 }).expect(409);
    await api.kasir.post(path, { ...clicks(1), counter: 'total' }).expect(404);
    const wrong = clicks(70);
    await api.kasir.post(path, wrong).expect(201);
    const cancel = { id: randomUUID(), reason: 'x' };
    await api.a.post(`${path}/${wrong.id}/void`, cancel).expect(200);
    const { body } = await api.a
      .post(`${path}/${wrong.id}/void`, cancel)
      .expect(200);

    expect((body as DesignJob).clicks).toMatchObject([
      { clicks: 7, enteredBy: 'kasir', void: null },
      { clicks: 70, void: { enteredBy: 'a' } },
    ]);
    await read(1_000, 10).expect(201);
    expect((await readings())[0]!.use).toMatchObject({ jobs: 7, waste: 3 });
    expect(await paper()).toBe(1_000);
  });
});

describe('the report', () => {
  const report = async (of = month): Promise<MachineReport> =>
    (await api.a.get(`/reports/machines?month=${of}`).expect(200)).body;
  const buy = (quantity: number, amount: number) =>
    api.a
      .post('/stock/purchases', {
        id: randomUUID(),
        lines: [{ itemId: copier.materialId, quantity, amount }],
        note: '',
        fromDrawer: false,
      })
      .expect(201);

  async function busyDay() {
    await read(1_000).expect(201);
    // 25.000 and pens for 15.000, less 4.000. The copies bear 2.500 of it.
    await sell(100, 4_000, 5);
    await voidSale((await sell(10)).id);
    const { body } = await read(1_120).expect(201);
    await api.a
      .post(`/machines/${copier.id}/readings/${body[0].id}/waste`, {
        id: randomUUID(),
        sheets: 20,
      })
      .expect(200);
    const { body: categories } = await api.a.get('/expenses/categories');
    const { body: expense } = await api.a
      .post('/expenses', {
        id: randomUUID(),
        categoryId: categories.find(
          (c: { forPurchases: boolean }) => !c.forPurchases,
        ).id,
        description: 'Toner',
        amount: 9_000,
        day: today,
        fromDrawer: false,
        machineId: copier.id,
      })
      .expect(201);
    expect(expense.machineId).toBe(copier.id);
  }

  it('adds up what a machine earned and cost', async () => {
    await buy(500, 40_000);
    await buy(500, 30_000);
    await busyDay();

    const { ofMonth, ofThreeMonths, withoutCost, since } = await report();

    // Rp60 a sheet, from the latest purchase.
    expect(ofMonth).toEqual([
      {
        machineId: copier.id,
        name: 'Canon',
        revenue: 22_500,
        soldMaterial: 6_000,
        wastedMaterial: 1_200,
        expenses: 9_000,
        result: 6_300,
        clicks: 120,
        soldClicks: 100,
        jobClicks: 0,
        wasteClicks: 20,
      },
    ]);
    expect(ofThreeMonths).toEqual(ofMonth);
    expect(withoutCost).toEqual([]);
    expect(since).toBe(moveMonth(month, -2));
  });

  it('marks paper whose cost is not known', async () => {
    await busyDay();

    const { ofMonth, withoutCost } = await report();

    expect(ofMonth[0]).toMatchObject({
      revenue: 22_500,
      soldMaterial: null,
      wastedMaterial: null,
      result: null,
    });
    expect(withoutCost).toEqual([
      { materialId: copier.materialId, name: 'Kertas A4' },
    ]);
  });

  it('does not take the cost from a voided or an old purchase', async () => {
    await buy(500, 40_000);
    // As it was before each line had an amount.
    await api.db.execute(sql`update stock_movements set amount = null`);
    const { body: wrong } = await buy(500, 30_000);
    await api.a
      .post(`/stock/purchases/${wrong.id}/void`, {
        id: randomUUID(),
        reason: 'x',
      })
      .expect(200);
    await busyDay();

    expect((await report()).ofMonth[0]).toMatchObject({ soldMaterial: null });
  });

  it('puts a month in the three months that follow it', async () => {
    await buy(500, 30_000);
    await busyDay();

    const next = await report(moveMonth(month, 2));

    expect(next.ofMonth[0]).toMatchObject({ revenue: 0, clicks: null });
    expect(next.ofThreeMonths[0]).toMatchObject({ result: 6_300 });
    expect((await report(moveMonth(month, 3))).ofThreeMonths[0]).toMatchObject({
      revenue: 0,
    });
  });
});

it('separates Tenants', async () => {
  const { body } = await read(1_000).expect(201);
  const readingId = body[0].id;
  const path = `/machines/${copier.id}`;
  const cancel = { id: randomUUID(), reason: 'x' };
  const { body: categories } = await api.b.get('/expenses/categories');

  expect((await api.b.get('/machines')).body).toEqual([]);
  expect(
    (await api.b.get(`/reports/machines?month=${month}`)).body.ofMonth,
  ).toEqual([]);
  const answers = [
    await api.b.put(path, copier),
    await api.b.post('/machines', { ...copier, id: randomUUID() }),
    await api.b.get(`${path}/readings`),
    await api.b.post(`${path}/readings`, reading(2_000)),
    await api.b.post(`${path}/readings/${readingId}/void`, cancel),
    await api.b.post(`${path}/readings/${readingId}/waste`, {
      id: randomUUID(),
      sheets: 1,
    }),
    await api.b.post('/price-list/services', {
      ...photocopy(),
      variants: [
        { ...service.variants[0]!, id: randomUUID(), materials: [] },
      ],
    }),
    await api.b.post('/expenses', {
      id: randomUUID(),
      categoryId: categories.find(
        (c: { forPurchases: boolean }) => !c.forPurchases,
      ).id,
      description: 'Toner',
      amount: 1_000,
      day: today,
      fromDrawer: false,
      machineId: copier.id,
    }),
  ];

  expect(answers.map((answer) => answer.status)).toEqual(
    answers.map(() => 404),
  );
});

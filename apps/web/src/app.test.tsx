import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';

const PAPER = '6a1f6c1e-6f0e-4d57-9a53-0d1d0c4f3b11';
const variant = (id: string, paperSize: string) => ({
  id,
  paperSize,
  colour: null,
  sides: null,
  materials: [{ materialId: PAPER, quantity: 1 }],
  machine: null,
  tiers: [
    { minQuantity: 1, unitPrice: 300 },
    { minQuantity: 100, unitPrice: 250 },
  ],
});
const openSession = {
  id: 's',
  openedAt: new Date().toISOString(),
  openingCash: 100_000,
  expectedCash: 100_000,
  closed: null,
};

const me = {
  id: 'u1',
  username: 'siti',
  role: 'owner',
  tenantName: 'Toko Maju',
  mustChangePassword: false,
};

const stockItem = (id: string, kind: string, name: string, quantity: number) => ({
  id,
  kind,
  name,
  unit: kind === 'goods' ? 'pcs' : 'lembar',
  retired: false,
  quantity,
  started: true,
  lowStockLevel: null as number | null,
});

type Answer = { status?: number; body?: unknown };
let answers: Record<string, Answer | (() => Promise<Answer>)>;
const sent: { route: string; body: Record<string, unknown> }[] = [];

beforeEach(() => {
  sent.length = 0;
  answers = {
    'GET /me': { body: me },
    'GET /shop': { body: { name: 'Toko Maju', address: '', phone: '' } },
    'GET /cash-sessions/current': {
      body: { session: openSession, entries: [] },
    },
    'GET /stock': {
      body: [stockItem('pen', 'goods', 'Pulpen', 5), stockItem(PAPER, 'material', 'Kertas A4', 1_000)],
    },
    'GET /machines': { body: [] },
    'GET /price-list': {
      body: {
        categories: [
          { id: 'copies', name: 'Salinan', colour: 'blue', icon: 'copy', retired: false },
        ],
        services: [
          {
            id: 'copy',
            name: 'Fotokopi',
            retired: false,
            categoryId: 'copies',
            variants: [variant('a4', 'A4'), variant('f4', 'F4')],
          },
        ],
        goods: [
          { id: 'pen', name: 'Pulpen', retired: false, categoryId: null, price: 3_000 },
          { id: 'old', name: 'Barang lama', retired: true, categoryId: null, price: 1 },
        ],
      },
    },
  };
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const route = `${init.method} ${new URL(url, 'http://test').pathname.replace(/^\/api/, '')}`;
    if (init.method !== 'GET') {
      sent.push({ route, body: JSON.parse(init.body as string) });
    }
    const known = answers[route];
    const answer = typeof known === 'function' ? await known() : known;
    return new Response(JSON.stringify(answer?.body ?? {}), {
      status: known ? (answer?.status ?? 200) : 404,
    });
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function renderApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe('entering the app', () => {
  it('signs a visitor in, after a wrong password', async () => {
    answers['GET /me'] = { status: 401 };
    answers['GET /sign-in'] = { body: { tenantName: 'Toko Maju' } };
    answers['POST /sign-in'] = { status: 401 };
    const user = renderApp();

    await user.type(await screen.findByLabelText('Nama pengguna'), ' Siti');
    await user.type(screen.getByLabelText('Kata sandi'), 'salah{Enter}');
    expect((await screen.findByRole('alert')).textContent).toMatch(/salah/);
    answers['POST /sign-in'] = { body: me };
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByRole('heading', { name: 'Kasir' })).toBeDefined();
    expect(sent[0]!.body).toEqual({ username: 'siti', password: 'salah' });
  });

  it('says when no shop is at this address', async () => {
    const message = 'Tidak ada toko di alamat ini.';
    answers['GET /me'] = { status: 401 };
    answers['GET /sign-in'] = { status: 404, body: { message } };

    renderApp();

    expect(await screen.findByText(message)).toBeDefined();
    expect(screen.queryByLabelText('Kata sandi')).toBeNull();
  });

  it('asks for a new password after a temporary one', async () => {
    answers['GET /me'] = { body: { ...me, mustChangePassword: true } };
    answers['PUT /me/password'] = async () => {
      answers['GET /me'] = { body: me };
      return {};
    };
    const user = renderApp();

    await user.type(await screen.findByLabelText(/^Kata sandi baru/), 'rahasia1');
    await user.type(screen.getByLabelText(/^Ulangi/), 'rahasia2{Enter}');
    expect(screen.getByRole('alert').textContent).toMatch(/tidak sama/);
    expect(sent).toEqual([]);
    await user.type(screen.getByLabelText(/^Ulangi/), '{Backspace}1{Enter}');

    expect(await screen.findByRole('heading', { name: 'Kasir' })).toBeDefined();
    expect(sent[0]!.body).toEqual({ password: 'rahasia1' });
  });

  it('shows the sign-in form when the session ends during use', async () => {
    answers['GET /sign-in'] = { body: { tenantName: 'Toko Maju' } };
    answers['GET /sales'] = { status: 401 };
    const user = renderApp();

    await user.click(
      await screen.findByRole('tab', { name: 'Daftar Transaksi' }),
    );

    expect(await screen.findByLabelText('Kata sandi')).toBeDefined();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('shows the menu in order, starting at Kasir', async () => {
    renderApp();

    const menu = await screen.findByRole('navigation', { name: 'Menu utama' });
    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Kasir',
      'Desain',
      'Pesanan Cetak',
      'Stok',
      'Harga',
      'Mesin',
      'Biaya',
      'Laporan',
      'Riwayat Kas',
      'Data Toko',
      'Pengguna',
    ]);
    expect(await screen.findByRole('heading', { name: 'Kasir' })).toBeDefined();
  });

  it('shrinks the menu to icons, and remembers it', async () => {
    const user = renderApp();
    await user.click(
      await screen.findByRole('button', { name: 'Kecilkan menu' }),
    );
    expect(screen.queryByText('siti')).toBeNull();
    cleanup();

    renderApp();

    const expand = await screen.findByRole('button', { name: 'Lebarkan menu' });
    expect(screen.getByRole('link', { name: 'Riwayat Kas' })).toBeDefined();
    await user.click(expand);
    expect(screen.getByText('siti')).toBeDefined();
  });

  it('explains an error of the API in Indonesian', async () => {
    answers['GET /me'] = { status: 500 };

    renderApp();

    expect(
      await screen.findByText(
        'Terjadi kesalahan di server. Coba lagi.',
        undefined,
        { timeout: 3_000 },
      ),
    ).toBeDefined();
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});

describe('the counter', () => {
  const total = () => screen.getByTestId('total').textContent;
  const saved = (body: Record<string, unknown>) => ({
    ...body,
    number: '20261224-001',
    createdAt: new Date().toISOString(),
    lines: [],
    subtotal: body.total,
    change: 0,
    void: null,
  });

  it('makes a whole Sale with only the keyboard', async () => {
    answers['POST /sales'] = async () => ({ body: saved(sent[0]!.body) });
    const user = renderApp();
    await screen.findByRole('heading', { name: 'Kasir' });

    await user.keyboard('/150 foto{Enter}');
    await user.keyboard('2 pul{Enter}');
    expect(total()).toBe('Rp43.500');
    await user.type(screen.getByLabelText('Tunai (Rp)'), '50000{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Struk' })).toBeDefined();
    expect(sent).toEqual([
      {
        route: 'POST /sales',
        body: {
          id: expect.any(String),
          lines: [
            {
              kind: 'service',
              serviceId: 'copy',
              variantId: 'a4',
              quantity: 150,
            },
            { kind: 'goods', goodsId: 'pen', quantity: 2 },
          ],
          discount: 0,
          discountReason: '',
          cashReceived: 50_000,
          total: 43_500,
        },
      },
    ]);
  });

  it('shows only the items of a pressed Category, and searches all', async () => {
    const user = renderApp();
    const block = await screen.findByRole('button', { name: 'Salinan' });
    const items = () =>
      ['Fotokopi', 'Pulpen'].filter((name) =>
        screen.queryByRole('button', { name }),
      );

    await user.click(block);
    expect(items()).toEqual(['Fotokopi']);
    await user.keyboard('/pul');
    expect(items()).toEqual(['Pulpen']);
    await user.keyboard('{Enter}');
    expect(total()).toBe('Rp3.000');
    expect(items()).toEqual(['Fotokopi']);
    await user.click(block);
    expect(items()).toEqual(['Fotokopi', 'Pulpen']);
    await user.click(screen.getByRole('button', { name: 'Lainnya' }));
    expect(items()).toEqual(['Pulpen']);
  });

  it('warns about too little stock, and still sells', async () => {
    const user = renderApp();
    await screen.findByRole('heading', { name: 'Kasir' });

    await user.keyboard('/5 pul{Enter}');
    expect(screen.queryByText(/^Stok tidak cukup/)).toBeNull();
    await user.keyboard('1 pul{Enter}1001 foto{Enter}');
    await user.click(screen.getByRole('button', { name: 'Uang pas' }));

    expect(screen.getByText(/^Stok tidak cukup/).textContent).toContain(
      'Pulpen (sisa 5), Kertas A4 (sisa 1.000)',
    );
    expect(
      screen
        .getByRole('button', { name: 'Bayar & Cetak' })
        .hasAttribute('disabled'),
    ).toBe(false);
  });

  it('sends one Sale on a double click, and the same ID after an error', async () => {
    answers['POST /sales'] = async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return { status: 500 };
    };
    const user = renderApp();
    await user.click(await screen.findByRole('button', { name: 'Pulpen' }));
    await user.click(screen.getByRole('button', { name: /^Tambah Rp/ }));
    await user.click(screen.getByRole('button', { name: 'Uang pas' }));
    const pay = screen.getByRole('button', { name: 'Bayar & Cetak' });

    await user.dblClick(pay);
    await screen.findByText('Terjadi kesalahan di server. Coba lagi.');
    expect(sent).toHaveLength(1);
    await user.click(pay);

    expect(sent).toHaveLength(2);
    expect(new Set(sent.map(({ body }) => body.id)).size).toBe(1);
  });

  it('does not offer retired items, and needs enough cash', async () => {
    const user = renderApp();

    await user.click(await screen.findByRole('button', { name: 'Pulpen' }));
    await user.click(screen.getByRole('button', { name: /^Tambah Rp/ }));
    await user.type(screen.getByLabelText('Tunai (Rp)'), '2000');

    expect(screen.queryByText('Barang lama')).toBeNull();
    expect(screen.getByText('Kurang')).toBeDefined();
    expect(
      screen
        .getByRole('button', { name: 'Bayar & Cetak' })
        .hasAttribute('disabled'),
    ).toBe(true);
  });

  it('refuses a Discount above the subtotal', async () => {
    const user = renderApp();
    await user.click(await screen.findByRole('button', { name: 'Pulpen' }));
    await user.click(screen.getByRole('button', { name: /^Tambah Rp/ }));

    await user.type(screen.getByLabelText('Diskon (Rp)'), '3001');

    expect(screen.getByRole('alert').textContent).toContain('Diskon');
  });

  it('changes the options of a line in the order', async () => {
    const user = renderApp();
    await screen.findByRole('heading', { name: 'Kasir' });
    await user.keyboard('/foto{Enter}');

    await user.click(screen.getByRole('button', { name: 'Ubah Fotokopi' }));
    const dialog = await screen.findByRole('dialog', { name: 'Fotokopi' });
    await user.click(within(dialog).getByRole('button', { name: 'F4' }));
    await user.click(within(dialog).getByRole('button', { name: /^Simpan/ }));

    expect(await screen.findByText('F4')).toBeDefined();
  });

  it('removes a line at quantity 1, or from its options', async () => {
    const user = renderApp();
    await screen.findByRole('heading', { name: 'Kasir' });
    await user.keyboard('/2 pul{Enter}150 foto{Enter}');

    await user.click(screen.getByRole('button', { name: 'Kurangi Pulpen' }));
    await user.click(screen.getByRole('button', { name: 'Hapus Pulpen' }));
    expect(total()).toBe('Rp37.500');
    await user.click(screen.getByRole('button', { name: 'Ubah Fotokopi' }));
    await user.click(
      await screen.findByRole('button', { name: 'Hapus dari pesanan' }),
    );

    expect(screen.getByText('Belum ada barang atau layanan.')).toBeDefined();
  });

  it('asks to open a Cash Session first', async () => {
    answers['GET /cash-sessions/current'] = {
      body: { session: null, entries: [] },
    };

    answers['POST /cash-sessions'] = async () => {
      answers['GET /cash-sessions/current'] = {
        body: { session: openSession, entries: [] },
      };
      return { body: openSession };
    };
    const user = renderApp();

    await user.type(await screen.findByLabelText(/^Kas awal/), '100000');
    expect(screen.queryByRole('region', { name: 'Pesanan' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Daftar Transaksi' })).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Mulai kasir' }));

    expect(
      await screen.findByRole('region', { name: 'Pesanan' }),
    ).toBeDefined();
    expect(sent[0]!.body).toMatchObject({ openingCash: 100_000 });
  });

  it('keeps the order while other tabs are used', async () => {
    answers['GET /sales'] = { body: [] };
    answers['POST /cash-sessions/current/entries'] = {};
    const user = renderApp();
    await screen.findByRole('heading', { name: 'Kasir' });
    await user.keyboard('/2 pul{Enter}');

    await user.click(screen.getByRole('tab', { name: 'Daftar Transaksi' }));
    expect(await screen.findByText(/^Belum ada transaksi/)).toBeDefined();
    await user.click(screen.getByRole('tab', { name: 'Kas masuk/keluar' }));
    await user.type(screen.getByLabelText('Jumlah (Rp)'), '50000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(sent[0]!.body).toMatchObject({ kind: 'cash-in', amount: 50_000 });
    await user.click(screen.getByRole('tab', { name: 'Tutup sesi' }));
    expect(screen.getByText(/pesanan yang belum dibayar/)).toBeDefined();
    await user.click(screen.getByRole('tab', { name: 'Kasir' }));

    expect(total()).toBe('Rp6.000');
  });
});

describe('the price list', () => {
  it('refuses a negative price and an empty name', async () => {
    const user = renderApp('/harga');
    await user.click(await screen.findByRole('tab', { name: 'Barang' }));
    await user.click(screen.getByRole('button', { name: 'Tambah barang' }));
    const dialog = await screen.findByRole('dialog');
    const save = within(dialog).getByRole('button', { name: 'Simpan' });

    await user.type(within(dialog).getByLabelText('Harga jual (Rp)'), '-500');
    await user.click(save);
    expect(within(dialog).getByRole('alert').textContent).toBe(
      'Nama harus diisi.',
    );
    await user.type(within(dialog).getByLabelText('Nama'), 'Map');
    await user.click(save);

    expect(within(dialog).getByRole('alert').textContent).toMatch(/^Nominal/);
    expect(sent).toEqual([]);
  });

  it('saves a new Service with a tier', async () => {
    answers['POST /price-list/services'] = {};
    const user = renderApp('/harga');
    await user.click(
      await screen.findByRole('button', { name: 'Tambah layanan' }),
    );
    const dialog = await screen.findByRole('dialog');
    const form = within(dialog);

    await user.type(form.getByLabelText('Nama'), 'Print');
    await user.click(form.getByLabelText('Warna'));
    await user.click(form.getByRole('button', { name: /tingkat jumlah/ }));
    await user.type(form.getByLabelText('Mulai jumlah, tingkat 2'), '50');
    await user.type(form.getByLabelText('Harga Warna, tingkat 1'), '1000');
    await user.type(form.getByLabelText('Harga Warna, tingkat 2'), '800');
    await user.click(form.getByRole('button', { name: 'Simpan' }));

    expect(sent[0]!.body).toMatchObject({
      name: 'Print',
      variants: [
        {
          paperSize: null,
          colour: 'colour',
          tiers: [
            { minQuantity: 1, unitPrice: 1_000 },
            { minQuantity: 50, unitPrice: 800 },
          ],
        },
      ],
    });
  });
});

it('says how much is missing after a Cash Session is closed', async () => {
  answers['POST /cash-sessions/s/close'] = async () => {
    answers['GET /cash-sessions/current'] = {
      body: { session: null, entries: [] },
    };
    return {
      body: {
        ...openSession,
        closed: {
          closedAt: new Date().toISOString(),
          countedCash: 95_000,
          difference: -5_000,
        },
      },
    };
  };
  const user = renderApp();
  await user.click(await screen.findByRole('tab', { name: 'Tutup sesi' }));

  await user.type(screen.getByLabelText(/setelah dihitung/), '95000');
  await user.click(screen.getByRole('button', { name: 'Tutup sesi sekarang' }));

  expect(await screen.findByText('Sesi kas ditutup.')).toBeDefined();
  expect(screen.getByText('Kurang Rp5.000')).toBeDefined();
});

it('receives a purchase only when it says where the money came from', async () => {
  answers['POST /stock/purchases'] = {};
  const user = renderApp('/stok');
  await user.click(await screen.findByRole('button', { name: 'Terima barang' }));
  const form = within(await screen.findByRole('dialog'));
  await user.selectOptions(form.getByRole('combobox'), 'Kertas A4');
  await user.type(form.getByLabelText('Jumlah, baris 1'), '500');
  await user.type(form.getByLabelText('Dibayar (Rp), baris 1'), '30000');

  await user.click(form.getByRole('button', { name: 'Simpan' }));
  expect(form.getByRole('alert').textContent).toBe('Pilih uangnya dari mana.');
  expect(sent).toEqual([]);
  await user.click(form.getByRole('button', { name: 'Bukan dari laci' }));
  await user.click(form.getByRole('button', { name: 'Simpan' }));

  expect(sent[0]!.body).toMatchObject({
    lines: [{ itemId: PAPER, quantity: 500, amount: 30_000 }],
    fromDrawer: false,
  });
});

it('warns on every screen when stock is low', async () => {
  answers['GET /stock'] = {
    body: [
      { ...stockItem('pen', 'goods', 'Pulpen', 5), lowStockLevel: 5 },
      { ...stockItem('map', 'goods', 'Map', 0), started: false, lowStockLevel: 5 },
    ],
  };

  renderApp('/data-toko');

  // At the top of the screen, for a PC and for a phone.
  expect(await screen.findAllByText('1 stok menipis')).toHaveLength(2);
});

describe('a Design Job', () => {
  const job = (paid: number) => ({
    id: 'job',
    customerName: 'Budi',
    phone: '0812',
    description: 'Banner',
    price: 200_000,
    dueDate: '2020-01-01',
    fileLink: '',
    status: 'ordered',
    downPaymentPercent: 50,
    createdAt: new Date().toISOString(),
    payments: [
      { id: 'p1', amount: paid, createdAt: new Date().toISOString(), void: null },
    ],
    clicks: [],
    refund: 0,
    finishedAt: null,
  });

  it.each([
    [50_000, true],
    [100_000, false],
  ])('with %i paid, starting is blocked: %s', async (paid, blocked) => {
    answers['GET /design-jobs'] = { body: [job(paid)] };
    const user = renderApp('/desain');
    await user.click(await screen.findByRole('button', { name: /^Budi/ }));

    const start = await screen.findByRole('button', { name: 'Didesain' });

    expect(start.hasAttribute('disabled')).toBe(blocked);
    expect(screen.getByText('(terlambat)')).toBeDefined();
  });

  it('is cancelled with the refund that was shown', async () => {
    answers['GET /design-jobs'] = { body: [job(150_000)] };
    answers['POST /design-jobs/job/cancel'] = {};
    const user = renderApp('/desain');
    await user.click(await screen.findByRole('button', { name: /^Budi/ }));

    await user.click(
      await screen.findByRole('button', { name: 'Batalkan pesanan' }),
    );
    expect(await screen.findByText('Rp50.000', { selector: 'strong' })).toBeDefined();
    await user.click(
      screen.getByRole('button', { name: 'Batalkan pesanan ini' }),
    );

    expect(sent[0]!.body).toMatchObject({ refund: 50_000 });
  });
});

describe('a machine', () => {
  const reading = (id: string, change = {}) => ({
    id,
    createdAt: '2026-12-24T03:00:00.000Z',
    enteredBy: 'siti',
    isReset: false,
    values: [{ counter: 'total', value: 1_000 }],
    use: null,
    wastedSheets: null,
    void: null,
    ...change,
  });
  beforeEach(() => {
    answers['GET /machines'] = {
      body: [
        {
          id: PAPER,
          name: 'Canon',
          counting: 'total',
          materialId: PAPER,
          retired: false,
        },
      ],
    };
  });

  it('refuses a lower reading unless the counter was reset', async () => {
    answers['GET /machines/' + PAPER + '/readings'] = { body: [reading('r1')] };
    answers['POST /machines/' + PAPER + '/readings'] = {};
    const user = renderApp('/mesin');
    await user.click(await screen.findByRole('button', { name: /^Canon/ }));

    await user.type(await screen.findByLabelText(/^Angka/), '10{Enter}');
    expect(screen.getByRole('alert').textContent).toMatch(/lebih kecil/);
    expect(sent).toEqual([]);
    await user.click(screen.getByLabelText(/direset/));
    await user.click(screen.getByRole('button', { name: 'Simpan angka' }));

    expect(sent[0]!.body).toMatchObject({
      isReset: true,
      values: [{ counter: 'total', value: 10 }],
    });
  });

  it('suggests the wasted sheets, which can be changed', async () => {
    const use = { clicks: 105, sold: 100, jobs: 0, waste: 5, counters: [] };
    answers['GET /machines/' + PAPER + '/readings'] = {
      body: [reading('r2', { use }), reading('r1')],
    };
    answers['POST /machines/' + PAPER + '/readings/r2/waste'] = {};
    const user = renderApp('/mesin');
    await user.click(await screen.findByRole('button', { name: /^Canon/ }));
    await user.click(await screen.findByRole('button', { name: /^Konfirmasi/ }));
    const form = within(await screen.findByRole('dialog'));

    const sheets = form.getByLabelText<HTMLInputElement>(/^Lembar terbuang/);
    expect(sheets.value).toBe('5');
    await user.clear(sheets);
    await user.type(sheets, '3{Enter}');

    expect(sent[0]!.body).toMatchObject({ sheets: 3 });
  });

  it('can be set on a Service, two clicks for two sides', async () => {
    answers['POST /price-list/services'] = {};
    const user = renderApp('/harga');
    await user.click(
      await screen.findByRole('button', { name: 'Tambah layanan' }),
    );
    const form = within(await screen.findByRole('dialog'));

    await user.type(form.getByLabelText('Nama'), 'Print');
    await user.click(form.getByLabelText('Jumlah sisi'));
    await user.type(form.getByLabelText('Harga 2 sisi, tingkat 1'), '500');
    await user.selectOptions(form.getByLabelText('Mesin untuk 2 sisi'), 'Canon');
    await user.click(form.getByRole('button', { name: 'Simpan' }));

    expect(sent[0]!.body).toMatchObject({
      variants: [{ machine: { machineId: PAPER, counter: 'total', clicks: 2 } }],
    });
  });
});

describe('a Kasir', () => {
  beforeEach(() => {
    answers['GET /me'] = { body: { ...me, role: 'kasir' } };
  });

  it('sees no Biaya, Laporan or Pengguna, also not by address', async () => {
    renderApp('/biaya');

    // Sent to the first screen.
    expect(await screen.findByRole('heading', { name: 'Kasir' })).toBeDefined();
    expect(
      screen.getAllByRole('link').map((link) => link.textContent),
    ).toEqual(['Kasir', 'Desain', 'Pesanan Cetak', 'Stok', 'Harga', 'Mesin', 'Riwayat Kas', 'Data Toko']);
  });

  it.each([
    ['/harga', 'Fotokopi', ['Tambah layanan', 'Ubah Fotokopi']],
    ['/stok', 'Pulpen', ['Terima barang', 'Tambah bahan', 'Ubah Pulpen']],
    ['/mesin', 'Mesin', ['Tambah mesin']],
    ['/data-toko', undefined, ['Simpan']],
  ])('reads %s without buttons to change it', async (path, text, hidden) => {
    renderApp(path);

    if (text) await screen.findAllByText(text);
    else await screen.findByLabelText('Nama toko');

    for (const name of hidden) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });
});

it('adds a Kasir with a temporary password', async () => {
  answers['GET /users'] = {
    body: [{ id: 'u1', username: 'siti', role: 'owner', active: true }],
  };
  answers['POST /users'] = {};
  const user = renderApp('/pengguna');
  await user.click(
    await screen.findByRole('button', { name: 'Tambah pengguna' }),
  );
  const form = within(await screen.findByRole('dialog'));

  await user.type(form.getByLabelText(/^Nama pengguna/), 'Budi');
  await user.type(form.getByLabelText(/^Kata sandi/), 'pendek{Enter}');
  expect(form.getByRole('alert').textContent).toMatch(/minimal 8/);
  await user.type(form.getByLabelText(/^Kata sandi/), '123{Enter}');

  expect(sent).toEqual([
    {
      route: 'POST /users',
      body: {
        id: expect.any(String),
        username: 'budi',
        role: 'kasir',
        password: 'pendek123',
      },
    },
  ]);
});

describe('Print Orders', () => {
  const uploads: { path: string; file: File }[] = [];
  let uploadStatus: number;
  beforeEach(() => {
    uploads.length = 0;
    uploadStatus = 204;
    vi.stubGlobal(
      'XMLHttpRequest',
      class {
        upload = {};
        status = 0;
        responseText = '';
        path = '';
        onload = () => {};
        onloadend = () => {};
        open(_: string, path: string) {
          this.path = path;
        }
        setRequestHeader() {}
        send(file: File) {
          uploads.push({ path: this.path, file });
          this.status = uploadStatus;
          this.onload();
          this.onloadend();
        }
      },
    );
    answers['GET /me'] = { status: 401 };
    answers['GET /customer-orders/shop'] = {
      body: { shopName: 'Toko Maju', open: true },
    };
    answers['POST /customer-orders'] = {};
  });

  const pdf = new File(['%PDF-'], 'tugas.pdf');
  /** The API as it is after the order was sent. */
  function acceptOrders() {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const id = /customer-orders\/([^/]+)\/send$/.exec(url)?.[1];
      if (id) {
        const order = { id, number: 'A-07', status: 'waiting' };
        answers[`GET /customer-orders/${id}`] = { body: order };
        answers[`POST /customer-orders/${id}/send`] = { body: order };
        answers[`POST /customer-orders/${id}/cancel`] = {};
      }
      return original(url, init);
    });
  }

  it('lets a customer send files without signing in, and shows the order again', async () => {
    acceptOrders();
    const user = renderApp('/pesan');
    await user.type(await screen.findByLabelText('Nama'), 'Budi');
    await user.click(screen.getByRole('button', { name: 'Kirim pesanan' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Pilih file/);
    await user.upload(screen.getByLabelText(/^File/), [
      pdf,
      new File(['x'], 'foto.png'),
    ]);
    const card = within(screen.getByRole('listitem', { name: 'foto.png' }));
    await user.click(card.getByRole('button', { name: 'Warna' }));
    await user.click(card.getByRole('button', { name: 'Kertas foto' }));
    uploadStatus = 500;
    await user.click(screen.getByRole('button', { name: 'Kirim pesanan' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/server/);
    uploadStatus = 204;
    await user.click(screen.getByRole('button', { name: 'Coba kirim lagi' }));

    expect((await screen.findByText(/Sebutkan nomor/)).textContent).toMatch(
      'A-07',
    );
    const created = sent.filter((s) => s.route === 'POST /customer-orders');
    expect(created[1]).toEqual(created[0]);
    expect(created[0]!.body).toMatchObject({
      customerName: 'Budi',
      files: [
        { name: 'tugas.pdf', size: 5, colour: 'black-and-white', copies: 1 },
        { name: 'foto.png', colour: 'colour', paper: 'photo', sides: 1 },
      ],
    });
    // The first one failed, and was sent again.
    expect(uploads.map((upload) => upload.file.name)).toEqual([
      'tugas.pdf',
      'tugas.pdf',
      'foto.png',
    ]);

    cleanup();
    const again = renderApp('/pesan');
    expect(await screen.findByText(/Sebutkan nomor/)).toBeDefined();
    await again.click(screen.getByRole('button', { name: 'Batalkan pesanan' }));
    await again.click(screen.getByRole('button', { name: 'Ya, batalkan' }));
    expect(await screen.findByLabelText('Nama')).toBeDefined();
  });

  it('refuses a file that the shop cannot print', async () => {
    renderApp('/pesan');
    // Some phones ignore which kinds of file are asked for.
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(await screen.findByLabelText(/^File/), [
      new File(['x'], 'foto.heic'),
      pdf,
    ]);

    expect(screen.getByRole('alert').textContent).toMatch(/^foto\.heic: /);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('says when the shop is closed, and when an order was deleted', async () => {
    answers['GET /customer-orders/shop'] = {
      body: { shopName: 'Toko Maju', open: false },
    };
    renderApp('/pesan');
    expect(await screen.findByText(/Toko sedang tutup/)).toBeDefined();
    expect(screen.queryByLabelText('Nama')).toBeNull();
    cleanup();

    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
    const own = [
      { id: 'gone', day: day.format(new Date()) },
      { id: 'yesterday', day: '2026-01-01' },
    ];
    localStorage.setItem('own-print-orders', JSON.stringify(own));
    renderApp('/pesan');
    expect(await screen.findAllByText(/sudah dihapus/)).toHaveLength(1);
  });

  it('are counted in the menu, and opened only after taking them', async () => {
    answers['GET /me'] = { body: me };
    const order = {
      id: 'o1',
      number: 'A-07',
      customerName: 'Budi',
      status: 'waiting',
      takenBy: null as string | null,
      sentAt: new Date().toISOString(),
      fileCount: 1,
    };
    answers['GET /print-orders'] = async () => ({ body: [order] });
    answers['GET /print-orders/o1'] = async () => ({
      body: {
        ...order,
        phone: '',
        note: 'Jilid',
        files: [
          {
            id: 'f1',
            name: 'tugas.pdf',
            size: 5,
            colour: 'colour',
            paper: 'sticker',
            paperSize: 'A3',
            sides: 2,
            copies: 3,
          },
        ],
      },
    });
    answers['PUT /print-orders/o1/status'] = async () => {
      Object.assign(order, sent.at(-1)!.body, { takenBy: 'siti' });
      return {};
    };
    const user = renderApp();
    await user.click(
      await screen.findByRole('link', { name: /^Pesanan Cetak.*1 menunggu$/ }),
    );
    await user.click(await screen.findByRole('button', { name: 'Ambil A-07' }));

    const link = await screen.findByRole('link', { name: 'Unduh tugas.pdf' });
    expect(link.getAttribute('href')).toBe('/api/print-orders/o1/files/f1');
    expect(link.closest('li')!.textContent).toMatch(
      /3 rangkap · Warna · Kertas stiker · A3 · Bolak-balik/,
    );
    expect(screen.getByText('Jilid')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Pesanan Cetak' })).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Selesai' }));
    await vi.waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Selesai' })).toBeNull(),
    );
  });

  it('have a poster with the address of this shop', async () => {
    answers['GET /me'] = { body: me };
    const user = renderApp('/pesanan-cetak');

    await user.click(await screen.findByRole('tab', { name: 'Poster QR' }));

    expect(
      (await screen.findAllByText(`${window.location.origin}/pesan`)).length,
    ).toBeGreaterThan(0);
  });
});

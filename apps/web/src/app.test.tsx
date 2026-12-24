import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app';

const session = vi.hoisted(() => ({ isSignedIn: true }));

vi.mock('@clerk/react', () => {
  const getToken = () => Promise.resolve('token');
  return {
    useAuth: () => ({ ...session, userId: 'user_1', getToken }),
    useClerk: () => ({ signOut: vi.fn() }),
    SignIn: () => <p>formulir masuk</p>,
    ClerkLoading: () => null,
    ClerkFailed: () => null,
  };
});

beforeEach(() => {
  session.isSignedIn = true;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function apiAnswers(status: number, body: unknown = {}) {
  const fetch = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function renderApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

it('shows the sign-in form to a visitor without calling the API', () => {
  session.isSignedIn = false;
  const fetch = apiAnswers(200);

  renderApp();

  expect(screen.getByText('formulir masuk')).toBeDefined();
  expect(fetch).not.toHaveBeenCalled();
});

it('shows the menu in order, starting at Kasir', async () => {
  const fetch = apiAnswers(200, { email: 'owner@example.com' });

  renderApp();

  const menu = await screen.findByRole('navigation', { name: 'Menu utama' });
  expect(
    within(menu)
      .getAllByRole('link')
      .map((link) => link.textContent),
  ).toEqual([
    'Kasir',
    'Sesi Kas',
    'Desain',
    'Stok',
    'Harga',
    'Biaya',
    'Laporan',
  ]);
  expect(screen.getByRole('heading', { name: 'Kasir' })).toBeDefined();
  expect(fetch).toHaveBeenCalledWith(
    'http://localhost:3000/me',
    expect.objectContaining({
      headers: { Authorization: 'Bearer token' },
    }),
  );
});

it.each([
  [403, 'Akun ini tidak memiliki akses ke KelolaKios.'],
  [500, 'Terjadi kesalahan saat menghubungi server.'],
])('explains an API answer of %i in Indonesian', async (status, message) => {
  apiAnswers(status);

  renderApp();

  expect(await screen.findByText(message)).toBeDefined();
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.getByRole('button', { name: 'Keluar' })).toBeDefined();
});

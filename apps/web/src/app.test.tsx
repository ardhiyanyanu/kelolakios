import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from './app';

it('shows the app name and an Indonesian description', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: 'KelolaKios' })).toBeDefined();
  expect(screen.getByText(/mengelola penjualan/)).toBeDefined();
});

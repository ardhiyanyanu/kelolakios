import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// All environment variables live in the .env file of the repository.
const { PORT = '3000' } = loadEnv('', '../..', 'PORT');

/** Passes /api to the API, as the Caddyfile does. Keeps the Host header. */
const server = {
  port: 5173,
  strictPort: true,
  proxy: {
    '/api': {
      target: `http://localhost:${PORT}`,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Never answers for the API, not even with the page of the app.
      workbox: { navigateFallbackDenylist: [/^\/api(\/|$)/] },
      manifest: {
        name: 'KelolaKios',
        short_name: 'KelolaKios',
        description: 'Penjualan, desain, stok, dan keuangan toko.',
        lang: 'id',
        display: 'standalone',
        theme_color: '#2563eb',
        background_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  resolve: { tsconfigPaths: true },
  server,
  preview: server,
  test: { environment: 'jsdom' },
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// The API accepts browser calls only from this address (WEB_ORIGIN).
const server = { port: 5173, strictPort: true };

export default defineConfig({
  // All environment variables live in the .env file of the repository.
  envDir: '../..',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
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
  test: {
    environment: 'jsdom',
    env: { VITE_API_URL: 'http://localhost:3000' },
  },
});

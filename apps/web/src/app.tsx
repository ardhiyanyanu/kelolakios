import { APP_NAME } from '@kelolakios/shared';

export function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-3xl font-bold text-primary md:text-4xl">
        {APP_NAME}
      </h1>
      <p className="text-muted-foreground">
        Aplikasi untuk mengelola penjualan, desain, stok, dan keuangan toko.
      </p>
    </main>
  );
}

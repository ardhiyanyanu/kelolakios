import { useAuth, useClerk } from '@clerk/react';
import { APP_NAME } from '@kelolakios/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from '@/components/app-shell';
import { StatusScreen } from '@/components/status-screen';
import { Button } from '@/components/ui/button';
import { ShopDetailsPage, SignInPage, useMe } from '@/features/auth';
import { CashSessionStatus, SessionHistoryPage } from '@/features/cash-session';
import { PriceListPage } from '@/features/price-list';
import { CounterPage, SalesPage } from '@/features/sales';
import { errorMessage } from '@/lib/error-message';
import { createQueryClient } from '@/lib/query-client';
import { MENU } from './menu';

/** Menu entries without a page here are not built yet. */
const PAGES: Record<string, ReactNode> = {
  '/': <CounterPage />,
  '/harga': <PriceListPage />,
  '/riwayat-kas': <SessionHistoryPage />,
  '/data-toko': <ShopDetailsPage />,
};

export function App() {
  const { isSignedIn, userId } = useAuth();

  // Also covers the time while Clerk loads; the page says so itself.
  return isSignedIn ? (
    // The key drops everything that was loaded for another account.
    <LoadedData key={userId}>
      <SignedInApp />
    </LoadedData>
  ) : (
    <SignInPage />
  );
}

function LoadedData({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function SignedInApp() {
  const { signOut } = useClerk();
  const me = useMe();

  const signOutButton = (
    <Button
      variant="outline"
      className="h-11 w-full"
      onClick={() => void signOut()}
    >
      Keluar
    </Button>
  );

  if (me.isFetching && !me.data) {
    return <StatusScreen message="Memuat…" />;
  }
  if (!me.data) {
    return (
      <StatusScreen message={errorMessage(me.error)}>
        <div className="flex w-48 flex-col gap-2">
          <Button className="h-11" onClick={() => void me.refetch()}>
            Coba lagi
          </Button>
          {signOutButton}
        </div>
      </StatusScreen>
    );
  }
  if (me.data === 'no-access') {
    return (
      <StatusScreen message="Akun ini tidak memiliki akses ke KelolaKios.">
        <div className="w-48">{signOutButton}</div>
      </StatusScreen>
    );
  }

  return (
    <AppShell
      title={APP_NAME}
      groups={MENU}
      status={<CashSessionStatus />}
      footer={
        <div className="flex flex-col gap-2">
          <p className="truncate text-sm text-muted-foreground">
            {me.data.email}
          </p>
          {signOutButton}
        </div>
      }
    >
      <Routes>
        {MENU.flatMap((group) => group.items).map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={PAGES[item.path] ?? <EmptyScreen title={item.label} />}
          />
        ))}
        <Route path="/transaksi" element={<SalesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

/** Stands in until the feature of this menu entry is built. */
function EmptyScreen({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}

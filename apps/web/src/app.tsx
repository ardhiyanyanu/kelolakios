import { APP_NAME, type Me } from '@kelolakios/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { AppShell } from '@/components/app-shell';
import { ErrorText } from '@/components/query-content';
import { StatusScreen } from '@/components/status-screen';
import { Button } from '@/components/ui/button';
import {
  ChangePasswordPage,
  ROLE_LABELS,
  ShopDetailsPage,
  SignInPage,
  useForgetMe,
  useMe,
  UsersPage,
  useSignOut,
} from '@/features/auth';
import { CashSessionStatus, SessionHistoryPage } from '@/features/cash-session';
import { DesignJobsPage } from '@/features/design-jobs';
import { ExpensesPage } from '@/features/expenses';
import { MachinesPage } from '@/features/machines';
import { PriceListPage } from '@/features/price-list';
import {
  CustomerOrderPage,
  ORDER_PATH,
  PrintOrdersPage,
  useWaitingPrintOrders,
} from '@/features/print-orders';
import { ReportsPage } from '@/features/reports';
import { CounterPage, SalesPage } from '@/features/sales';
import { LowStockNotice, StockPage } from '@/features/stock';
import { AccessProvider, useAccess } from '@/lib/access';
import { errorMessage } from '@/lib/error-message';
import { createQueryClient } from '@/lib/query-client';
import { MENU } from './menu';

/** The page of every entry in the menu. */
const PAGES: Record<string, ReactNode> = {
  '/': <CounterPage />,
  '/desain': <DesignJobsPage />,
  '/pesanan-cetak': <PrintOrdersPage />,
  '/stok': <StockPage />,
  '/harga': <PriceListPage />,
  '/mesin': <MachinesPage />,
  '/biaya': <ExpensesPage />,
  '/laporan': <ReportsPage />,
  '/riwayat-kas': <SessionHistoryPage />,
  '/data-toko': <ShopDetailsPage />,
  '/pengguna': <UsersPage />,
};

export function App() {
  const [client] = useState(() => createQueryClient());
  const { pathname } = useLocation();
  return (
    <QueryClientProvider client={client}>
      {/* For customers, who do not sign in. */}
      {pathname === ORDER_PATH ? <CustomerOrderPage /> : <Entrance />}
    </QueryClientProvider>
  );
}

/** Finds out who is signed in, and shows the app only to them. */
function Entrance() {
  const me = useMe();
  const forgetMe = useForgetMe();
  const signOut = useSignOut();

  if (me.isPending) {
    return <StatusScreen message="Memuat…" />;
  }
  if (me.data === undefined) {
    return (
      <StatusScreen message={errorMessage(me.error)}>
        <Button className="h-11 w-48" onClick={() => void me.refetch()}>
          Coba lagi
        </Button>
      </StatusScreen>
    );
  }
  if (me.data === null) {
    return <SignInPage />;
  }

  const signOutButton = (
    <>
      <ErrorText error={signOut.error} />
      <Button
        variant="outline"
        className="h-11 w-full"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        Keluar
      </Button>
    </>
  );
  if (me.data.mustChangePassword) {
    return (
      <ChangePasswordPage username={me.data.username}>
        {signOutButton}
      </ChangePasswordPage>
    );
  }
  return (
    // The key drops everything that was loaded for another user.
    <LoadedData key={me.data.id} onSignedOut={forgetMe}>
      <AccessProvider role={me.data.role}>
        <SignedInApp me={me.data} signOutButton={signOutButton} />
      </AccessProvider>
    </LoadedData>
  );
}

function LoadedData({
  onSignedOut,
  children,
}: {
  onSignedOut: () => void;
  children: ReactNode;
}) {
  const [client] = useState(() => createQueryClient(onSignedOut));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function SignedInApp({
  me,
  signOutButton,
}: {
  me: Me;
  signOutButton: ReactNode;
}) {
  const can = useAccess();
  const waitingOrders = useWaitingPrintOrders(can('print-orders', 'read'));
  const menu = MENU.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => can(item.module, 'read'))
      .map((item) =>
        item.module === 'print-orders'
          ? { ...item, waiting: waitingOrders }
          : item,
      ),
  })).filter((group) => group.items.length > 0);

  return (
    <AppShell
      title={APP_NAME}
      shop={{ name: me.tenantName, role: ROLE_LABELS[me.role] }}
      groups={menu}
      status={
        <div className="flex items-center gap-2">
          <LowStockNotice />
          <CashSessionStatus />
        </div>
      }
      footer={
        <div className="flex flex-col gap-2">
          <p className="truncate text-sm text-muted-foreground">
            {me.username}
          </p>
          {signOutButton}
        </div>
      }
    >
      <Routes>
        {menu.flatMap((group) => group.items).map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={PAGES[item.path]}
          />
        ))}
        <Route path="/transaksi" element={<SalesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

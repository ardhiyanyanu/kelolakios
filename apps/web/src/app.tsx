import { useAuth, useClerk } from '@clerk/react';
import { APP_NAME } from '@kelolakios/shared';
import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from '@/components/app-shell';
import { StatusScreen } from '@/components/status-screen';
import { Button } from '@/components/ui/button';
import { SignInPage, useMe } from '@/features/auth';
import { MENU } from './menu';

export function App() {
  const { isSignedIn } = useAuth();

  // Also covers the time while Clerk loads; the page says so itself.
  return isSignedIn ? <SignedInApp /> : <SignInPage />;
}

function SignedInApp() {
  const { signOut } = useClerk();
  const { state, retry } = useMe();

  const signOutButton = (
    <Button
      variant="outline"
      className="h-11 w-full"
      onClick={() => void signOut()}
    >
      Keluar
    </Button>
  );

  if (state.status === 'loading') {
    return <StatusScreen message="Memuat…" />;
  }
  if (state.status === 'no-access') {
    return (
      <StatusScreen message="Akun ini tidak memiliki akses ke KelolaKios.">
        <div className="w-48">{signOutButton}</div>
      </StatusScreen>
    );
  }
  if (state.status !== 'ready') {
    return (
      <StatusScreen
        message={
          state.status === 'offline'
            ? 'Tidak ada koneksi internet.'
            : 'Terjadi kesalahan saat menghubungi server.'
        }
      >
        <div className="flex w-48 flex-col gap-2">
          <Button className="h-11" onClick={retry}>
            Coba lagi
          </Button>
          {signOutButton}
        </div>
      </StatusScreen>
    );
  }

  return (
    <AppShell
      title={APP_NAME}
      items={MENU}
      footer={
        <div className="flex flex-col gap-2">
          <p className="truncate text-sm text-muted-foreground">
            {state.me.email}
          </p>
          {signOutButton}
        </div>
      }
    >
      <Routes>
        {MENU.map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={<EmptyScreen title={item.label} />}
          />
        ))}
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

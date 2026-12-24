import { ClerkFailed, ClerkLoading, SignIn } from '@clerk/react';
import { APP_NAME } from '@kelolakios/shared';

export function SignInPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
      <h1 className="text-3xl font-bold text-primary">{APP_NAME}</h1>
      <ClerkLoading>
        <p className="text-muted-foreground">Memuat…</p>
      </ClerkLoading>
      <ClerkFailed>
        <p role="alert" className="text-center">
          Halaman masuk tidak bisa dimuat. Periksa koneksi internet, lalu muat
          ulang halaman.
        </p>
      </ClerkFailed>
      <SignIn routing="hash" fallbackRedirectUrl="/" />
    </main>
  );
}

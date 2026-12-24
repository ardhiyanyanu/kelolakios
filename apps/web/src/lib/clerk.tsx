import { idID } from '@clerk/localizations';
import { ClerkProvider } from '@clerk/react';
import type { ReactNode } from 'react';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const NO_ACCESS = 'Akun ini tidak memiliki akses ke KelolaKios.';

// Clerk's Indonesian texts lack some messages for refused accounts.
const localization = {
  ...idID,
  unstable__errors: {
    ...idID.unstable__errors,
    external_account_not_found: NO_ACCESS,
    not_allowed_access: NO_ACCESS,
    sign_up_mode_restricted: NO_ACCESS,
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!publishableKey) {
    throw new Error('VITE_CLERK_PUBLISHABLE_KEY is not set. See .env.example.');
  }
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      localization={localization}
      appearance={{ variables: { colorPrimary: '#2563eb' } }}
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}

import { APP_NAME } from '@kelolakios/shared';
import { QueryContent } from '@/components/query-content';
import { SignInForm } from '../components/sign-in-form';
import { useSignInInfo } from '../hooks/use-me';

/** Names the shop, or says that the address belongs to none. */
export function SignInPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-sidebar p-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs">
      <h1 className="text-center text-3xl font-bold text-primary">
        {APP_NAME}
      </h1>
      <QueryContent query={useSignInInfo()}>
        {({ tenantName }) => (
          <>
            <p className="text-center font-medium break-words">{tenantName}</p>
            <SignInForm />
          </>
        )}
      </QueryContent>
      </div>
    </main>
  );
}

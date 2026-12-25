import { APP_NAME } from '@kelolakios/shared';
import { QueryContent } from '@/components/query-content';
import { SignInForm } from '../components/sign-in-form';
import { useSignInInfo } from '../hooks/use-me';

/** Names the shop, or says that the address belongs to none. */
export function SignInPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-xs flex-col justify-center gap-4 p-4">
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
    </main>
  );
}

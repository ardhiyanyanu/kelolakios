import { setPasswordSchema } from '@kelolakios/shared';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useChangePassword } from '../hooks/use-me';

/** Shown instead of the app until a temporary password is replaced. */
export function ChangePasswordPage({
  username,
  children,
}: {
  username: string;
  /** A way out, such as the sign-out button. */
  children: ReactNode;
}) {
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const change = useChangePassword();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = setPasswordSchema.safeParse({ password });
    const problem =
      parsed.error?.issues[0]?.message ??
      (password === repeated ? undefined : 'Kedua kata sandi tidak sama.');
    setInvalid(problem);
    if (!problem) change.mutate(password);
  }

  return (
    <main className="grid min-h-svh place-items-center bg-sidebar p-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs">
      <h1 className="text-2xl font-bold">Ganti kata sandi</h1>
      <p>
        Kata sandi Anda masih sementara. Buat kata sandi baru untuk melanjutkan.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {/* For password managers, which save it with the new password. */}
        <input
          type="hidden"
          name="username"
          autoComplete="username"
          value={username}
        />
        <Field label="Kata sandi baru" hint="Minimal 8 karakter.">
          <Input
            className="h-11"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
          />
        </Field>
        <Field label="Ulangi kata sandi baru">
          <Input
            className="h-11"
            type="password"
            autoComplete="new-password"
            value={repeated}
            onChange={(event) => setRepeated(event.currentTarget.value)}
          />
        </Field>
        <ErrorText error={invalid ?? change.error} />
        <Button type="submit" className="h-11" disabled={change.isPending}>
          Simpan
        </Button>
      </form>
      {children}
      </div>
    </main>
  );
}

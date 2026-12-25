import { signInSchema } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSignIn } from '../hooks/use-me';

const REFUSED =
  'Nama pengguna atau kata sandi salah. Setelah 5 kali salah, nama pengguna dikunci 15 menit.';

export function SignInForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const signIn = useSignIn();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = signInSchema.safeParse({ username, password });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) signIn.mutate(parsed.data);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Nama pengguna">
        <Input
          className="h-11"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(event) => setUsername(event.currentTarget.value)}
        />
      </Field>
      <Field label="Kata sandi">
        <Input
          className="h-11"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </Field>
      <ErrorText
        error={invalid ?? (signIn.data === null ? REFUSED : signIn.error)}
      />
      <Button type="submit" className="h-11" disabled={signIn.isPending}>
        Masuk
      </Button>
    </form>
  );
}

import { setPasswordSchema, type TenantUser } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useResetPassword } from '../hooks/use-users';
import { TemporaryPasswordField } from './temporary-password-field';

export function ResetPasswordForm({
  user,
  onClose,
}: {
  user: TenantUser;
  onClose: () => void;
}) {
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const save = useResetPassword();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = setPasswordSchema.safeParse({ password });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      save.mutate({ id: user.id, password }, { onSuccess: onClose });
    }
  }

  return (
    <Modal title={`Reset kata sandi ${user.username}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TemporaryPasswordField value={password} onChange={setPassword} />
        <p className="text-sm text-muted-foreground">
          Pengguna ini keluar dari semua perangkat.
        </p>
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

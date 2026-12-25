import type { TenantUser } from '@kelolakios/shared';
import { useState } from 'react';
import { Badge } from '@/components/badge';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import { cn } from '@/lib/utils';
import { useSetActive } from '../hooks/use-users';
import { AddUserForm } from './add-user-form';
import { DeactivateDialog } from './deactivate-dialog';
import { ResetPasswordForm } from './reset-password-form';
import { RoleForm } from './role-form';
import { ROLE_LABELS } from './role-labels';

type Opened =
  | { form: 'add' }
  | { form: 'role' | 'password' | 'deactivate'; user: TenantUser };

export function UserList({ users }: { users: TenantUser[] }) {
  const [opened, setOpened] = useState<Opened>();
  const close = () => setOpened(undefined);
  const canChange = useAccess()('users', 'write');
  const reactivate = useSetActive();

  return (
    <>
      {canChange && (
        <Button
          className="h-11 self-start"
          onClick={() => setOpened({ form: 'add' })}
        >
          Tambah pengguna
        </Button>
      )}
      <ErrorText error={reactivate.error} />
      <ul className="divide-y rounded-xl border">
        {users.map((user) => (
          <li
            key={user.id}
            className="flex flex-col gap-2 p-3 md:flex-row md:items-center"
          >
            <div className={cn('min-w-0 flex-1', !user.active && 'opacity-60')}>
              <p className="font-medium break-words">
                {user.username} {!user.active && <Badge>Nonaktif</Badge>}
              </p>
              <p className="text-sm text-muted-foreground">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
            {canChange && (
              <div className="flex flex-wrap gap-2">
                {user.active ? (
                  <>
                    <Button
                      variant="outline"
                      className="h-11"
                      aria-label={`Ubah peran ${user.username}`}
                      onClick={() => setOpened({ form: 'role', user })}
                    >
                      Ubah peran
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11"
                      aria-label={`Reset kata sandi ${user.username}`}
                      onClick={() => setOpened({ form: 'password', user })}
                    >
                      Reset kata sandi
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11"
                      aria-label={`Nonaktifkan ${user.username}`}
                      onClick={() => setOpened({ form: 'deactivate', user })}
                    >
                      Nonaktifkan
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={reactivate.isPending}
                    aria-label={`Aktifkan lagi ${user.username}`}
                    onClick={() =>
                      reactivate.mutate({ id: user.id, active: true })
                    }
                  >
                    Aktifkan lagi
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {opened?.form === 'add' && <AddUserForm onClose={close} />}
      {opened?.form === 'role' && (
        <RoleForm user={opened.user} onClose={close} />
      )}
      {opened?.form === 'password' && (
        <ResetPasswordForm user={opened.user} onClose={close} />
      )}
      {opened?.form === 'deactivate' && (
        <DeactivateDialog user={opened.user} onClose={close} />
      )}
    </>
  );
}

import type { Role, TenantUser } from '@kelolakios/shared';
import { UserIcon } from 'lucide-react';
import { useState } from 'react';
import { Detail, Details } from '@/components/details';
import { ListRow, RowList } from '@/components/list-row';
import { ErrorText } from '@/components/query-content';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';
import type { Tone } from '@/lib/tone';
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

  const [openId, setOpenId] = useState<string>();
  const open = users.find((user) => user.id === openId);

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.username,
          content: (
            <>
              <Details>
                <Detail label="Peran">{ROLE_LABELS[open.role]}</Detail>
                <Detail label="Status">
                  {open.active ? 'Aktif' : 'Nonaktif'}
                </Detail>
              </Details>
              {canChange && (
                <UserActions
                  user={open}
                  onOpen={(form) => setOpened({ form, user: open })}
                />
              )}
            </>
          ),
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {canChange && (
        <Button
          className="h-11 self-start"
          onClick={() => setOpened({ form: 'add' })}
        >
          Tambah pengguna
        </Button>
      )}
      <RowList>
        {users.map((user) => (
          <ListRow
            key={user.id}
            icon={UserIcon}
            tone={user.active ? ROLE_TONES[user.role] : 'gray'}
            title={user.username}
            detail={ROLE_LABELS[user.role]}
            status={
              !user.active && <StatusLabel tone="gray">Nonaktif</StatusLabel>
            }
            faded={!user.active}
            chosen={user.id === openId}
            onOpen={() => setOpenId(user.id)}
          />
        ))}
      </RowList>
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
    </SplitView>
  );
}

function UserActions({
  user,
  onOpen,
}: {
  user: TenantUser;
  onOpen: (form: 'role' | 'password' | 'deactivate') => void;
}) {
  const reactivate = useSetActive();
  if (!user.active) {
    return (
      <>
        <Button
          className="h-11 self-start"
          disabled={reactivate.isPending}
          aria-label={`Aktifkan lagi ${user.username}`}
          onClick={() => reactivate.mutate({ id: user.id, active: true })}
        >
          Aktifkan lagi
        </Button>
        <ErrorText error={reactivate.error} />
      </>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        className="h-11"
        aria-label={`Ubah peran ${user.username}`}
        onClick={() => onOpen('role')}
      >
        Ubah peran
      </Button>
      <Button
        variant="outline"
        className="h-11"
        aria-label={`Reset kata sandi ${user.username}`}
        onClick={() => onOpen('password')}
      >
        Reset kata sandi
      </Button>
      <Button
        variant="outline"
        className="h-11 text-destructive"
        aria-label={`Nonaktifkan ${user.username}`}
        onClick={() => onOpen('deactivate')}
      >
        Nonaktifkan
      </Button>
    </div>
  );
}

const ROLE_TONES: Record<Role, Tone> = { owner: 'violet', kasir: 'blue' };

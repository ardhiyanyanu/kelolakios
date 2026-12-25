import type { TenantUser } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useSetRole } from '../hooks/use-users';
import { ROLE_OPTIONS } from './role-labels';

export function RoleForm({
  user,
  onClose,
}: {
  user: TenantUser;
  onClose: () => void;
}) {
  const [role, setRole] = useState(user.role);
  const save = useSetRole();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    save.mutate({ id: user.id, role }, { onSuccess: onClose });
  }

  return (
    <Modal title={`Ubah peran ${user.username}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ChoiceGroup
          label="Peran"
          options={ROLE_OPTIONS}
          value={role}
          onChange={setRole}
        />
        <p className="text-sm text-muted-foreground">
          Pengguna ini harus masuk lagi setelah perannya berubah.
        </p>
        <ErrorText error={save.error} />
        <Button
          type="submit"
          className="h-11"
          disabled={save.isPending || role === user.role}
        >
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

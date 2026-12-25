import { createUserSchema, type Role } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateUser } from '../hooks/use-users';
import { ROLE_OPTIONS } from './role-labels';
import { TemporaryPasswordField } from './temporary-password-field';

export function AddUserForm({ onClose }: { onClose: () => void }) {
  // Made once, so that a double click makes one user.
  const [id] = useState(() => crypto.randomUUID());
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<Role>('kasir');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const save = useCreateUser();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createUserSchema.safeParse({ id, username, role, password });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal title="Tambah pengguna" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Nama pengguna"
          hint="Untuk masuk. Tidak bisa diubah nanti."
        >
          <Input
            className="h-11"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.currentTarget.value)}
          />
        </Field>
        <ChoiceGroup
          label="Peran"
          options={ROLE_OPTIONS}
          value={role}
          onChange={setRole}
        />
        <TemporaryPasswordField value={password} onChange={setPassword} />
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

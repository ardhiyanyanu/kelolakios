import type { TenantUser } from '@kelolakios/shared';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useSetActive } from '../hooks/use-users';

export function DeactivateDialog({
  user,
  onClose,
}: {
  user: TenantUser;
  onClose: () => void;
}) {
  const save = useSetActive();

  return (
    <Modal title={`Nonaktifkan ${user.username}`} onClose={onClose}>
      <p>
        Pengguna ini keluar dari semua perangkat dan tidak bisa masuk lagi.
        Catatannya tetap ada, dan ia bisa diaktifkan lagi nanti.
      </p>
      <ErrorText error={save.error} />
      <Button
        variant="destructive"
        className="h-11"
        disabled={save.isPending}
        onClick={() =>
          save.mutate({ id: user.id, active: false }, { onSuccess: onClose })
        }
      >
        Nonaktifkan
      </Button>
    </Modal>
  );
}

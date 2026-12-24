import { calculateJobMoney, type DesignJob } from '@kelolakios/shared';
import { useState } from 'react';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import { useCancelJob } from '../hooks/use-design-jobs';

/** The shop keeps the Down Payment, and gives back what was paid above it. */
export function CancelJobDialog({
  job,
  onClose,
}: {
  job: DesignJob;
  onClose: () => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const cancel = useCancelJob();
  const { paid, refundIfCancelled: refund } = calculateJobMoney(job);

  return (
    <Modal title="Batalkan pesanan" onClose={onClose}>
      <p>
        {refund > 0 ? (
          <>
            Kembalikan <strong>{formatRupiah(refund)}</strong> kepada pelanggan.
            Uang ini keluar dari sesi kas yang sedang terbuka. Uang muka{' '}
            {formatRupiah(paid - refund)} tidak dikembalikan.
          </>
        ) : paid > 0 ? (
          <>
            Yang sudah dibayar, {formatRupiah(paid)}, adalah uang muka dan tidak
            dikembalikan.
          </>
        ) : (
          'Belum ada pembayaran, jadi tidak ada uang yang dikembalikan.'
        )}
      </p>
      <p className="text-muted-foreground">
        Pesanan yang dibatalkan tidak bisa dibuka lagi.
      </p>
      <ErrorText error={cancel.error} />
      <Button
        variant="destructive"
        className="h-11"
        disabled={cancel.isPending}
        onClick={() =>
          cancel.mutate({ jobId: job.id, id, refund }, { onSuccess: onClose })
        }
      >
        Batalkan pesanan ini
      </Button>
    </Modal>
  );
}

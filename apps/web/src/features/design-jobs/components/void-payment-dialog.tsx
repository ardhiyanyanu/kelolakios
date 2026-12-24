import type { DesignJob, JobPayment } from '@kelolakios/shared';
import { VoidForm } from '@/components/void-form';
import { formatRupiah } from '@/lib/format';
import { useVoidPayment } from '../hooks/use-design-jobs';

export function VoidPaymentDialog({
  job,
  payment,
  onClose,
}: {
  job: DesignJob;
  payment: JobPayment;
  onClose: () => void;
}) {
  const save = useVoidPayment();

  return (
    <VoidForm
      title="Batalkan pembayaran"
      action="Batalkan pembayaran"
      isPending={save.isPending}
      error={save.error}
      onSubmit={(input) =>
        save.mutate(
          { jobId: job.id, paymentId: payment.id, ...input },
          { onSuccess: onClose },
        )
      }
      onClose={onClose}
    >
      {formatRupiah(payment.amount)} keluar dari sesi kas yang sedang terbuka.
      {job.status === 'completed' &&
        ' Pesanan ini kembali ke status Siap diambil.'}
    </VoidForm>
  );
}

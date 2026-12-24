import type { DesignJob, JobPayment } from '@kelolakios/shared';
import { Modal } from '@/components/modal';
import { PrintPreview } from '@/components/print-preview';
import { QueryContent } from '@/components/query-content';
import {
  ReceiptPaper,
  ReceiptRow,
  ReceiptRule,
} from '@/components/receipt-paper';
import { Button } from '@/components/ui/button';
import { useShopDetails } from '@/features/auth';
import { formatDateTime, formatDay, formatRupiah } from '@/lib/format';

/** The receipt of one Payment, with what was still to be paid after it. */
export function PaymentReceiptDialog({
  job,
  payment,
  onClose,
}: {
  job: DesignJob;
  payment: JobPayment;
  onClose: () => void;
}) {
  const at = job.payments.findIndex((found) => found.id === payment.id);
  // The job may not be loaded again yet right after a new Payment.
  const before = at === -1 ? job.payments : job.payments.slice(0, at);
  const paid = [...before, payment].reduce(
    (sum, { amount, void: voided }) => sum + (voided ? 0 : amount),
    0,
  );

  return (
    <Modal title="Struk pembayaran" onClose={onClose}>
      <QueryContent query={useShopDetails()}>
        {(shop) => (
          <PrintPreview phoneNote="Struk dicetak dari PC, di pesanan ini.">
            <ReceiptPaper shop={shop}>
              <p className="font-bold">Pembayaran pesanan desain</p>
              <p>{formatDateTime(payment.createdAt)}</p>
              <ReceiptRule />
              <p>{job.customerName}</p>
              <p>{job.phone}</p>
              <p>{job.description}</p>
              <p>Target selesai {formatDay(job.dueDate)}</p>
              <ReceiptRule />
              <ReceiptRow label="Harga">{formatRupiah(job.price)}</ReceiptRow>
              <div className="text-sm font-bold">
                <ReceiptRow label="Dibayar">
                  {formatRupiah(payment.amount)}
                </ReceiptRow>
              </div>
              <ReceiptRow label="Total dibayar">{formatRupiah(paid)}</ReceiptRow>
              <ReceiptRow label="Sisa">
                {formatRupiah(job.price - paid)}
              </ReceiptRow>
            </ReceiptPaper>
          </PrintPreview>
        )}
      </QueryContent>
      <Button variant="outline" className="h-11" onClick={onClose}>
        Tutup
      </Button>
    </Modal>
  );
}

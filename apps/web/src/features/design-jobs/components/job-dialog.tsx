import {
  ACTIVE_JOB_STATUSES,
  calculateJobMoney,
  type DesignJob,
  isFinished,
  type JobPayment,
  whyNotMove,
} from '@kelolakios/shared';
import { type ReactNode, useState } from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { EnteredBy } from '@/components/entered-by';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatDay, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMoveJob } from '../hooks/use-design-jobs';
import { CancelJobDialog } from './cancel-job-dialog';
import { JobForm } from './job-form';
import { PaymentForm } from './payment-form';
import { PaymentReceiptDialog } from './payment-receipt-dialog';
import { isOverdue, STATUS_LABELS } from './status-labels';
import { VoidPaymentDialog } from './void-payment-dialog';

type Opened =
  | { as: 'edit' | 'cancel' }
  | { as: 'receipt' | 'void'; payment: JobPayment };

/** Everything about one job: its money, its status and its Payments. */
export function JobDialog({
  job,
  onClose,
}: {
  job: DesignJob;
  onClose: () => void;
}) {
  const [opened, setOpened] = useState<Opened>();
  const closeOpened = () => setOpened(undefined);
  const { paid, remaining, downPayment } = calculateJobMoney(job);
  const finished = isFinished(job.status);

  return (
    <Modal wide title={job.customerName} onClose={onClose}>
      <div className="flex min-w-0 flex-col gap-4">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 break-words">
          <Detail label="Telepon">{job.phone}</Detail>
          {job.description && (
            <Detail label="Pesanan">{job.description}</Detail>
          )}
          <Detail label="Target selesai">
            {formatDay(job.dueDate)}
            {isOverdue(job) && (
              <strong className="text-destructive"> (terlambat)</strong>
            )}
          </Detail>
          {job.fileLink && (
            <Detail label="File">
              <a
                href={job.fileLink}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                {job.fileLink}
              </a>
            </Detail>
          )}
        </dl>

        <dl className="grid grid-cols-2 gap-3 rounded-xl border p-3 md:grid-cols-4">
          <Figure label="Harga">{job.price}</Figure>
          <Figure label={`Uang muka (${job.downPaymentPercent}%)`}>
            {downPayment}
          </Figure>
          <Figure label="Dibayar">{paid}</Figure>
          {job.status === 'cancelled' ? (
            <Figure label="Dikembalikan">{job.refund}</Figure>
          ) : (
            <Figure label="Sisa">{remaining}</Figure>
          )}
        </dl>

        {finished ? (
          <p>
            <strong>{STATUS_LABELS[job.status]}</strong>
            {job.finishedAt && ` ${formatDateTime(job.finishedAt)}`}
            {job.refundedBy && ` · uang dikembalikan oleh ${job.refundedBy}`}
          </p>
        ) : (
          <StatusChoice job={job} />
        )}

        <section aria-label="Pembayaran" className="flex flex-col gap-2">
          <h3 className="font-bold">Pembayaran</h3>
          {job.payments.length === 0 ? (
            <p className="text-muted-foreground">Belum ada pembayaran.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {job.payments.map((payment) => (
                <Payment
                  key={payment.id}
                  payment={payment}
                  canVoid={job.status !== 'cancelled'}
                  onOpen={(as) => setOpened({ as, payment })}
                />
              ))}
            </ul>
          )}
          {!finished && remaining > 0 && (
            <PaymentForm
              // Starts again with the next Payment.
              key={job.payments.length}
              job={job}
              onPaid={(payment) => setOpened({ as: 'receipt', payment })}
            />
          )}
        </section>

        {!finished && (
          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button
              variant="outline"
              className="h-11"
              onClick={() => setOpened({ as: 'edit' })}
            >
              Ubah pesanan
            </Button>
            <Button
              variant="outline"
              className="h-11 text-destructive"
              onClick={() => setOpened({ as: 'cancel' })}
            >
              Batalkan pesanan
            </Button>
          </div>
        )}
      </div>

      {opened?.as === 'edit' && <JobForm job={job} onClose={closeOpened} />}
      {opened?.as === 'cancel' && (
        <CancelJobDialog job={job} onClose={closeOpened} />
      )}
      {opened?.as === 'void' && (
        <VoidPaymentDialog
          job={job}
          payment={opened.payment}
          onClose={closeOpened}
        />
      )}
      {opened?.as === 'receipt' && (
        <PaymentReceiptDialog
          job={job}
          payment={opened.payment}
          onClose={closeOpened}
        />
      )}
    </Modal>
  );
}

function StatusChoice({ job }: { job: DesignJob }) {
  const move = useMoveJob();
  const { paid, remaining, downPayment } = calculateJobMoney(job);
  const needsDownPayment = whyNotMove(job, 'designing') === 'needs-down-payment';

  return (
    <section aria-label="Status" className="flex flex-col gap-2">
      <h3 className="font-bold">Status</h3>
      <div className="flex flex-wrap gap-2">
        {ACTIVE_JOB_STATUSES.map((status) => (
          <ChoiceButton
            key={status}
            chosen={status === job.status}
            disabled={move.isPending || whyNotMove(job, status) !== undefined}
            onClick={() => {
              if (status !== job.status) move.mutate({ jobId: job.id, status });
            }}
          >
            {STATUS_LABELS[status]}
          </ChoiceButton>
        ))}
        <Button
          className="h-11"
          disabled={
            move.isPending || whyNotMove(job, 'completed') !== undefined
          }
          onClick={() => move.mutate({ jobId: job.id, status: 'completed' })}
        >
          Selesai, sudah diambil
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {needsDownPayment
          ? `Pengerjaan bisa dimulai setelah uang muka lunas, kurang ${formatRupiah(downPayment - paid)}.`
          : remaining > 0 &&
            `Pesanan bisa diselesaikan setelah lunas, kurang ${formatRupiah(remaining)}.`}
      </p>
      <ErrorText error={move.error} />
    </section>
  );
}

function Payment({
  payment,
  canVoid,
  onOpen,
}: {
  payment: JobPayment;
  canVoid: boolean;
  onOpen: (as: 'receipt' | 'void') => void;
}) {
  const amount = formatRupiah(payment.amount);
  return (
    <li className="flex flex-wrap items-center gap-2 p-3">
      <div className="min-w-0 flex-1 basis-40">
        <strong className={cn(payment.void && 'line-through')}>{amount}</strong>
        <p className="text-sm text-muted-foreground">
          {formatDateTime(payment.createdAt)}
          <EnteredBy username={payment.enteredBy} />
        </p>
        {payment.void && (
          <p className="text-sm break-words text-destructive">
            Dibatalkan {formatDateTime(payment.void.createdAt)}
            <EnteredBy username={payment.void.enteredBy} />: {payment.void.reason}
          </p>
        )}
      </div>
      {!payment.void && (
        <>
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Struk ${amount}`}
            onClick={() => onOpen('receipt')}
          >
            Struk
          </Button>
          {canVoid && (
            <Button
              variant="outline"
              className="h-11"
              aria-label={`Batalkan pembayaran ${amount}`}
              onClick={() => onOpen('void')}
            >
              Batalkan
            </Button>
          )}
        </>
      )}
    </li>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

function Figure({ label, children }: { label: string; children: number }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-bold tabular-nums">{formatRupiah(children)}</dd>
    </div>
  );
}

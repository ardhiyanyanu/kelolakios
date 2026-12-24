import { calculateJobMoney, type DesignJob } from '@kelolakios/shared';
import { Badge } from '@/components/badge';
import { formatDay, formatRupiah } from '@/lib/format';
import { isOverdue, STATUS_LABELS } from './status-labels';

/** One job in a list. Pressing it opens the job. */
export function JobItem({
  job,
  onOpen,
}: {
  job: DesignJob;
  onOpen: () => void;
}) {
  const { remaining } = calculateJobMoney(job);

  return (
    <li>
      <button
        type="button"
        className="flex w-full flex-col gap-1 p-3 text-left hover:bg-muted md:flex-row md:items-center md:gap-3"
        onClick={onOpen}
      >
        <span className="min-w-0 flex-1 break-words">
          <strong className="font-medium">{job.customerName}</strong>
          {job.description && ` · ${job.description}`}
          <span className="block text-sm text-muted-foreground">
            Target {formatDay(job.dueDate)}{' '}
            {isOverdue(job) && <Badge tone="warning">Terlambat</Badge>}
          </span>
        </span>
        <span className="shrink-0">
          <Badge>{STATUS_LABELS[job.status]}</Badge>
        </span>
        <span className="tabular-nums md:w-36 md:text-right">
          <strong>{formatRupiah(job.price)}</strong>
          {job.status !== 'cancelled' && (
            <span className="text-sm text-muted-foreground md:block max-md:ml-2">
              {remaining > 0 ? `sisa ${formatRupiah(remaining)}` : 'lunas'}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

import { calculateJobMoney, type DesignJob } from '@kelolakios/shared';
import { PaletteIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { ListRow, RowList } from '@/components/list-row';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { formatDay, formatRupiah } from '@/lib/format';
import { JobDetails } from './job-details';
import { isOverdue, STATUS_LABELS, STATUS_TONES } from './status-labels';

/** A list of jobs, with the one that is chosen. `children` goes below the list. */
export function JobSplitView({
  jobs,
  children,
}: {
  jobs: DesignJob[];
  children?: ReactNode;
}) {
  // By ID, so that the open job follows its changes. It closes by itself when
  // the job is finished and leaves this list.
  const [openId, setOpenId] = useState<string>();
  const open = jobs.find((job) => job.id === openId);

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.customerName,
          content: <JobDetails job={open} />,
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      <RowList>
        {jobs.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            chosen={job.id === openId}
            onOpen={() => setOpenId(job.id)}
          />
        ))}
      </RowList>
      {children}
    </SplitView>
  );
}

function JobRow({
  job,
  chosen,
  onOpen,
}: {
  job: DesignJob;
  chosen: boolean;
  onOpen: () => void;
}) {
  const { remaining } = calculateJobMoney(job);
  const tone = STATUS_TONES[job.status];

  return (
    <ListRow
      icon={PaletteIcon}
      tone={tone}
      title={
        <>
          {job.customerName}
          {job.description && (
            <span className="font-normal"> · {job.description}</span>
          )}
        </>
      }
      detail={`Target ${formatDay(job.dueDate)}`}
      status={
        <>
          {isOverdue(job) && <StatusLabel tone="red">Terlambat</StatusLabel>}
          <StatusLabel tone={tone}>{STATUS_LABELS[job.status]}</StatusLabel>
        </>
      }
      value={formatRupiah(job.price)}
      valueDetail={
        job.status !== 'cancelled' &&
        (remaining > 0 ? `sisa ${formatRupiah(remaining)}` : 'lunas')
      }
      faded={job.status === 'cancelled'}
      chosen={chosen}
      onOpen={onOpen}
    />
  );
}

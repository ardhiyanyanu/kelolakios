import { useState } from 'react';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useFinishedJobs } from '../hooks/use-design-jobs';
import { JobDialog } from './job-dialog';
import { JobItem } from './job-item';

/** Completed and Cancelled jobs, newest first. */
export function FinishedJobs() {
  const [openId, setOpenId] = useState<string>();
  const finished = useFinishedJobs();
  const jobs = finished.data?.pages.flatMap((page) => page.jobs) ?? [];
  const open = jobs.find((job) => job.id === openId);

  return (
    <>
      {finished.isPending && <p role="status">Memuat…</p>}
      {finished.isSuccess && jobs.length === 0 && (
        <p className="text-muted-foreground">Belum ada pesanan yang selesai.</p>
      )}
      <ul className="divide-y rounded-xl border empty:hidden">
        {jobs.map((job) => (
          <JobItem key={job.id} job={job} onOpen={() => setOpenId(job.id)} />
        ))}
      </ul>
      <ErrorText error={finished.error} />
      {(finished.hasNextPage || finished.isError) && (
        <Button
          variant="outline"
          className="h-11 self-start"
          disabled={finished.isFetching}
          onClick={() =>
            void (finished.data ? finished.fetchNextPage() : finished.refetch())
          }
        >
          {finished.isError ? 'Coba lagi' : 'Muat lebih banyak'}
        </Button>
      )}
      {open && <JobDialog job={open} onClose={() => setOpenId(undefined)} />}
    </>
  );
}

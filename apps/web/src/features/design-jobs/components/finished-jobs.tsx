import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useFinishedJobs } from '../hooks/use-design-jobs';
import { JobSplitView } from './job-split-view';

/** Completed and Cancelled jobs, newest first. */
export function FinishedJobs() {
  const finished = useFinishedJobs();
  const jobs = finished.data?.pages.flatMap((page) => page.jobs) ?? [];

  return (
    <JobSplitView jobs={jobs}>
      {finished.isPending && <p role="status">Memuat…</p>}
      {finished.isSuccess && jobs.length === 0 && (
        <p className="text-muted-foreground">Belum ada pesanan yang selesai.</p>
      )}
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
    </JobSplitView>
  );
}

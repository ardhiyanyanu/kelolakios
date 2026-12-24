import { useState } from 'react';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useUnfinishedJobs } from '../hooks/use-design-jobs';
import { JobDialog } from './job-dialog';
import { JobForm } from './job-form';
import { JobItem } from './job-item';

export function UnfinishedJobs() {
  const [isAdding, setIsAdding] = useState(false);
  // By ID, so that the open job follows its changes. It closes by itself when
  // the job is finished and leaves this list.
  const [openId, setOpenId] = useState<string>();

  return (
    <>
      <Button className="h-11 self-start" onClick={() => setIsAdding(true)}>
        Pesanan baru
      </Button>
      <QueryContent query={useUnfinishedJobs()}>
        {(jobs) => {
          const open = jobs.find((job) => job.id === openId);
          return (
            <>
              {jobs.length === 0 && (
                <p className="text-muted-foreground">
                  Tidak ada pesanan yang belum selesai.
                </p>
              )}
              <ul className="divide-y rounded-xl border empty:hidden">
                {jobs.map((job) => (
                  <JobItem
                    key={job.id}
                    job={job}
                    onOpen={() => setOpenId(job.id)}
                  />
                ))}
              </ul>
              {open && (
                <JobDialog job={open} onClose={() => setOpenId(undefined)} />
              )}
            </>
          );
        }}
      </QueryContent>
      {isAdding && <JobForm onClose={() => setIsAdding(false)} />}
    </>
  );
}

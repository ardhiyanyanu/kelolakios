import { calculateJobMoney } from '@kelolakios/shared';
import { useState } from 'react';
import { QueryContent } from '@/components/query-content';
import { SummaryCard, SummaryCards } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { formatNumber, formatRupiah } from '@/lib/format';
import { useUnfinishedJobs } from '../hooks/use-design-jobs';
import { JobForm } from './job-form';
import { JobSplitView } from './job-split-view';
import { isOverdue } from './status-labels';

export function UnfinishedJobs() {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <Button className="h-11 self-start" onClick={() => setIsAdding(true)}>
        Pesanan baru
      </Button>
      <QueryContent query={useUnfinishedJobs()}>
        {(jobs) =>
          jobs.length === 0 ? (
            <p className="text-muted-foreground">
              Tidak ada pesanan yang belum selesai.
            </p>
          ) : (
            <>
              <SummaryCards>
                <SummaryCard label="Dikerjakan" tone="blue">
                  {formatNumber(jobs.length)}
                </SummaryCard>
                <SummaryCard label="Lewat target" tone="red">
                  {formatNumber(jobs.filter(isOverdue).length)}
                </SummaryCard>
                <SummaryCard label="Sisa tagihan" tone="orange">
                  {formatRupiah(
                    jobs.reduce(
                      (sum, job) => sum + calculateJobMoney(job).remaining,
                      0,
                    ),
                  )}
                </SummaryCard>
              </SummaryCards>
              <JobSplitView jobs={jobs} />
            </>
          )
        }
      </QueryContent>
      {isAdding && <JobForm onClose={() => setIsAdding(false)} />}
    </>
  );
}

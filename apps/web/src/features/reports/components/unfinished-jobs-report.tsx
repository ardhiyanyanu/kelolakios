import { calculateJobMoney, shopToday } from '@kelolakios/shared';
import { QueryContent } from '@/components/query-content';
import {
  isOverdue,
  STATUS_LABELS,
  useUnfinishedJobs,
} from '@/features/design-jobs';
import { toTable } from '../hooks/report-table';
import { ReportView } from './report-view';

export function UnfinishedJobsReport() {
  return (
    <QueryContent query={useUnfinishedJobs()}>
      {(jobs) => {
        const money = jobs.map(calculateJobMoney);
        const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
        return (
          <ReportView
            fileName={`Pesanan desain ${shopToday()}`}
            tables={[
              toTable({
                title: 'Pesanan desain belum selesai',
                columns: [
                  {
                    label: 'Target selesai',
                    type: 'day',
                    value: (job) => job.dueDate,
                  },
                  {
                    label: 'Pelanggan',
                    type: 'text',
                    value: (job) => job.customerName,
                  },
                  { label: 'Telepon', type: 'text', value: (job) => job.phone },
                  {
                    label: 'Pesanan',
                    type: 'text',
                    value: (job) => job.description,
                  },
                  {
                    label: 'Status',
                    type: 'text',
                    value: (job) =>
                      STATUS_LABELS[job.status] +
                      (isOverdue(job) ? ', terlambat' : ''),
                  },
                  { label: 'Harga', type: 'rupiah', value: (job) => job.price },
                  {
                    label: 'Dibayar',
                    type: 'rupiah',
                    value: (job) => calculateJobMoney(job).paid,
                  },
                  {
                    label: 'Sisa',
                    type: 'rupiah',
                    value: (job) => calculateJobMoney(job).remaining,
                  },
                ],
                rows: jobs,
                total: [
                  'Total',
                  '',
                  '',
                  '',
                  '',
                  sum(jobs.map((job) => job.price)),
                  sum(money.map(({ paid }) => paid)),
                  sum(money.map(({ remaining }) => remaining)),
                ],
              }),
            ]}
          />
        );
      }}
    </QueryContent>
  );
}

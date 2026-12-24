import {
  type DesignJob,
  isFinished,
  type JobStatus,
  shopToday,
} from '@kelolakios/shared';

export const STATUS_LABELS: Record<JobStatus, string> = {
  ordered: 'Dipesan',
  designing: 'Didesain',
  'waiting-for-approval': 'Menunggu persetujuan',
  production: 'Diproduksi',
  'ready-for-pickup': 'Siap diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

/** The due date has passed and the job is not finished. */
export const isOverdue = (job: Pick<DesignJob, 'dueDate' | 'status'>) =>
  !isFinished(job.status) && job.dueDate < shopToday();

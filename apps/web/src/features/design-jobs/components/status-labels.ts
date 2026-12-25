import {
  type DesignJob,
  isFinished,
  type JobStatus,
  shopToday,
} from '@kelolakios/shared';
import type { Tone } from '@/lib/tone';

export const STATUS_LABELS: Record<JobStatus, string> = {
  ordered: 'Dipesan',
  designing: 'Didesain',
  'waiting-for-approval': 'Menunggu persetujuan',
  production: 'Diproduksi',
  'ready-for-pickup': 'Siap diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const STATUS_TONES: Record<JobStatus, Tone> = {
  ordered: 'gray',
  designing: 'violet',
  'waiting-for-approval': 'orange',
  production: 'blue',
  'ready-for-pickup': 'green',
  completed: 'teal',
  cancelled: 'red',
};

/** The due date has passed and the job is not finished. */
export const isOverdue = (job: Pick<DesignJob, 'dueDate' | 'status'>) =>
  !isFinished(job.status) && job.dueDate < shopToday();

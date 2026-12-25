import type {
  CancelDesignJob,
  CreateDesignJob,
  CreateJobClicks,
  CreateJobPayment,
  DesignJob,
  DesignJobSettings,
  FinishedJobPage,
  MoveDesignJob,
  VoidInput,
} from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

type OfJob<T> = T & { jobId: string };

/** By due date. */
export const getUnfinishedJobs = () => getJson<DesignJob[]>('/design-jobs');

/** Newest first, from the job that finished before this time. */
export const getFinishedJobs = (before: string | null) =>
  getJson<FinishedJobPage>(
    `/design-jobs/finished${before ? `?before=${encodeURIComponent(before)}` : ''}`,
  );

export const createJob = (job: CreateDesignJob) =>
  postJson<DesignJob>('/design-jobs', job);

export const updateJob = ({ id, ...job }: CreateDesignJob) =>
  putJson<DesignJob>(`/design-jobs/${id}`, job);

export const moveJob = ({ jobId, ...body }: OfJob<MoveDesignJob>) =>
  putJson<DesignJob>(`/design-jobs/${jobId}/status`, body);

export const payJob = ({ jobId, ...body }: OfJob<CreateJobPayment>) =>
  postJson<DesignJob>(`/design-jobs/${jobId}/payments`, body);

export const voidPayment = ({
  jobId,
  paymentId,
  ...body
}: OfJob<VoidInput> & { paymentId: string }) =>
  postJson<DesignJob>(
    `/design-jobs/${jobId}/payments/${paymentId}/void`,
    body,
  );

export const addClicks = ({ jobId, ...body }: OfJob<CreateJobClicks>) =>
  postJson<DesignJob>(`/design-jobs/${jobId}/clicks`, body);

export const voidClicks = ({
  jobId,
  clicksId,
  ...body
}: OfJob<VoidInput> & { clicksId: string }) =>
  postJson<DesignJob>(`/design-jobs/${jobId}/clicks/${clicksId}/void`, body);

export const cancelJob = ({ jobId, ...body }: OfJob<CancelDesignJob>) =>
  postJson<DesignJob>(`/design-jobs/${jobId}/cancel`, body);

export const getSettings = () =>
  getJson<DesignJobSettings>('/design-jobs/settings');

export const saveSettings = (settings: DesignJobSettings) =>
  putJson<DesignJobSettings>('/design-jobs/settings', settings);

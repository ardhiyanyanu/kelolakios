import type { CreateDesignJob } from '@kelolakios/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  addClicks,
  cancelJob,
  createJob,
  getFinishedJobs,
  getSettings,
  getUnfinishedJobs,
  moveJob,
  payJob,
  saveSettings,
  updateJob,
  voidClicks,
  voidPayment,
} from '../api/design-jobs-api';

const queryKey = ['design-jobs'];

export function useUnfinishedJobs() {
  return useQuery({
    queryKey: [...queryKey, 'unfinished'],
    queryFn: getUnfinishedJobs,
  });
}

export function useFinishedJobs() {
  return useInfiniteQuery({
    queryKey: [...queryKey, 'finished'],
    queryFn: ({ pageParam }) => getFinishedJobs(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) =>
      page.hasMore ? page.jobs.at(-1)?.finishedAt : undefined,
  });
}

export function useSaveJob(isNew: boolean) {
  return useMutation({
    mutationFn: (job: CreateDesignJob) =>
      isNew ? createJob(job) : updateJob(job),
    onSettled: useRefreshAll(),
  });
}

export function useMoveJob() {
  return useMutation({ mutationFn: moveJob, onSettled: useRefreshAll() });
}

export function usePayJob() {
  return useMutation({ mutationFn: payJob, onSettled: useRefreshAll() });
}

export function useVoidPayment() {
  return useMutation({ mutationFn: voidPayment, onSettled: useRefreshAll() });
}

export function useAddClicks() {
  return useMutation({ mutationFn: addClicks, onSettled: useRefreshAll() });
}

export function useVoidClicks() {
  return useMutation({ mutationFn: voidClicks, onSettled: useRefreshAll() });
}

export function useCancelJob() {
  return useMutation({ mutationFn: cancelJob, onSettled: useRefreshAll() });
}

export function useJobSettings() {
  return useQuery({ queryKey: [...queryKey, 'settings'], queryFn: getSettings });
}

export function useSaveJobSettings() {
  return useMutation({ mutationFn: saveSettings, onSettled: useRefreshAll() });
}

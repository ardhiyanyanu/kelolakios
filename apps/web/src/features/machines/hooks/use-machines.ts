import type { Machine } from '@kelolakios/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  confirmWaste,
  createMachine,
  createReading,
  getMachines,
  getReadings,
  updateMachine,
  voidReading,
} from '../api/machines-api';

const queryKey = ['machines'];

/** With those that are retired. */
export function useMachines() {
  return useQuery({ queryKey, queryFn: getMachines });
}

export function useReadings(machineId: string) {
  return useQuery({
    queryKey: [...queryKey, 'readings', machineId],
    queryFn: () => getReadings(machineId),
  });
}

export function useSaveMachine(isNew: boolean) {
  return useMutation({
    mutationFn: (machine: Machine) =>
      isNew ? createMachine(machine) : updateMachine(machine),
    onSettled: useRefreshAll(),
  });
}

export function useCreateReading() {
  return useMutation({ mutationFn: createReading, onSettled: useRefreshAll() });
}

export function useVoidReading() {
  return useMutation({ mutationFn: voidReading, onSettled: useRefreshAll() });
}

/** Also takes the sheets off the stock. */
export function useConfirmWaste() {
  return useMutation({ mutationFn: confirmWaste, onSettled: useRefreshAll() });
}

import type {
  ConfirmWaste,
  CreateMachine,
  CreateReading,
  Machine,
  MeterReading,
  VoidInput,
} from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

type OfMachine<T> = T & { machineId: string };
type OfReading<T> = OfMachine<T> & { readingId: string };

export const getMachines = () => getJson<Machine[]>('/machines');

export const createMachine = (machine: CreateMachine) =>
  postJson<Machine>('/machines', machine);

/** What it counts cannot change, so that is not sent. */
export const updateMachine = ({ id, name, materialId, retired }: Machine) =>
  putJson<Machine>(`/machines/${id}`, { name, materialId, retired });

/** Newest first. */
export const getReadings = (machineId: string) =>
  getJson<MeterReading[]>(`/machines/${machineId}/readings`);

export const createReading = ({
  machineId,
  ...body
}: OfMachine<CreateReading>) =>
  postJson<MeterReading[]>(`/machines/${machineId}/readings`, body);

export const voidReading = ({
  machineId,
  readingId,
  ...body
}: OfReading<VoidInput>) =>
  postJson<MeterReading[]>(
    `/machines/${machineId}/readings/${readingId}/void`,
    body,
  );

export const confirmWaste = ({
  machineId,
  readingId,
  ...body
}: OfReading<ConfirmWaste>) =>
  postJson<MeterReading[]>(
    `/machines/${machineId}/readings/${readingId}/waste`,
    body,
  );

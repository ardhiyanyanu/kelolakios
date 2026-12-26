import type {
  MovePrintOrder,
  PrintOrder,
  PrintOrderSummary,
} from '@kelolakios/shared';
import { downloadUrl, getJson, postJson, putJson } from '@/lib/http-client';

/** The oldest first. */
export const getPrintOrders = () =>
  getJson<PrintOrderSummary[]>('/print-orders');

export const getPrintOrder = (id: string) =>
  getJson<PrintOrder>(`/print-orders/${id}`);

export const movePrintOrder = ({
  id,
  ...body
}: MovePrintOrder & { id: string }) =>
  putJson<void>(`/print-orders/${id}/status`, body);

export const deletePrintOrder = (id: string) =>
  postJson<void>(`/print-orders/${id}/delete`, {});

export const printFileUrl = (orderId: string, fileId: string) =>
  downloadUrl(`/print-orders/${orderId}/files/${fileId}`);

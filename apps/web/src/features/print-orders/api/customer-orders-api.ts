import type {
  CreatePrintOrder,
  CustomerOrder,
  OrderPageInfo,
} from '@kelolakios/shared';
import { getJson, HttpError, postJson, putFile } from '@/lib/http-client';

export const getOrderPageInfo = () =>
  getJson<OrderPageInfo>('/customer-orders/shop');

/** `null`: it was deleted. */
export async function getCustomerOrder(
  id: string,
): Promise<CustomerOrder | null> {
  try {
    return await getJson<CustomerOrder>(`/customer-orders/${id}`);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
}

export const createCustomerOrder = (order: CreatePrintOrder) =>
  postJson<CustomerOrder>('/customer-orders', order);

export const uploadFile = (
  orderId: string,
  fileId: string,
  file: File,
  onProgress: (sentBytes: number) => void,
) => putFile(`/customer-orders/${orderId}/files/${fileId}`, file, onProgress);

export const sendCustomerOrder = (id: string) =>
  postJson<CustomerOrder>(`/customer-orders/${id}/send`, {});

export const cancelCustomerOrder = (id: string) =>
  postJson<void>(`/customer-orders/${id}/cancel`, {});

import type { CreateSale, Sale, VoidInput } from '@kelolakios/shared';
import { getJson, postJson } from '@/lib/http-client';

export const getSales = (day: string) => getJson<Sale[]>(`/sales?day=${day}`);

export const createSale = (sale: CreateSale) =>
  postJson<Sale>('/sales', sale);

export const voidSale = ({ saleId, ...body }: VoidInput & { saleId: string }) =>
  postJson<Sale>(`/sales/${saleId}/void`, body);

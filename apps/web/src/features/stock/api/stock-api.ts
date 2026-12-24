import type {
  AdjustStock,
  CreateMaterial,
  CreatePurchase,
  StartStock,
  StockItem,
  StockMovementPage,
} from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

export const getStock = () => getJson<StockItem[]>('/stock');

export const createMaterial = (material: CreateMaterial) =>
  postJson<StockItem>('/stock/materials', material);

export const updateMaterial = ({ id, ...material }: CreateMaterial) =>
  putJson<StockItem>(`/stock/materials/${id}`, material);

export const saveLowLevel = (id: string, lowStockLevel: number | null) =>
  putJson<StockItem>(`/stock/items/${id}/low-level`, { lowStockLevel });

/** Newest first, from the movement before `before`. */
export const getMovements = (itemId: string, before: number | null) =>
  getJson<StockMovementPage>(
    `/stock/items/${itemId}/movements${before === null ? '' : `?before=${before}`}`,
  );

export const startStock = ({
  itemId,
  ...body
}: StartStock & { itemId: string }) =>
  postJson<StockItem>(`/stock/items/${itemId}/start`, body);

export const adjustStock = ({
  itemId,
  ...body
}: AdjustStock & { itemId: string }) =>
  postJson<StockItem>(`/stock/items/${itemId}/adjustments`, body);

export const receivePurchase = (purchase: CreatePurchase) =>
  postJson<void>('/stock/purchases', purchase);

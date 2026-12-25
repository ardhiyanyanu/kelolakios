import type { Category, Goods, PriceList, Service } from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

export const getPriceList = () => getJson<PriceList>('/price-list');

export const createCategory = (category: Category) =>
  postJson<Category>('/price-list/categories', category);

export const updateCategory = ({ id, ...category }: Category) =>
  putJson<Category>(`/price-list/categories/${id}`, category);

export const createGoods = (goods: Goods) =>
  postJson<Goods>('/price-list/goods', goods);

export const updateGoods = ({ id, ...goods }: Goods) =>
  putJson<Goods>(`/price-list/goods/${id}`, goods);

export const createService = (service: Service) =>
  postJson<Service>('/price-list/services', service);

export const updateService = ({ id, ...service }: Service) =>
  putJson<Service>(`/price-list/services/${id}`, service);

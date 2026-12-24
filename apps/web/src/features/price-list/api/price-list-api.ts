import type { Goods, PriceList, Service } from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

export const getPriceList = () => getJson<PriceList>('/price-list');

export const createGoods = (goods: Goods) =>
  postJson<Goods>('/price-list/goods', goods);

export const updateGoods = ({ id, ...goods }: Goods) =>
  putJson<Goods>(`/price-list/goods/${id}`, goods);

export const createService = (service: Service) =>
  postJson<Service>('/price-list/services', service);

export const updateService = ({ id, ...service }: Service) =>
  putJson<Service>(`/price-list/services/${id}`, service);

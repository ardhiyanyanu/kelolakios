import { type CreatePrintOrder, shopToday } from '@kelolakios/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useStoredState } from '@/lib/use-stored-state';
import {
  cancelCustomerOrder,
  createCustomerOrder,
  getCustomerOrder,
  getOrderPageInfo,
  sendCustomerOrder,
  uploadFile,
} from '../api/customer-orders-api';

const STATUS_REFRESH_MS = 5_000;
const INFO_REFRESH_MS = 30_000;

export function useOrderPageInfo() {
  return useQuery({
    queryKey: ['order-page-info'],
    queryFn: getOrderPageInfo,
    refetchInterval: INFO_REFRESH_MS,
  });
}

/** `data` is `null` when the order was deleted. */
export function useCustomerOrder(id: string) {
  return useQuery({
    queryKey: ['customer-order', id],
    queryFn: () => getCustomerOrder(id),
    refetchInterval: (query) =>
      query.state.data === null ? false : STATUS_REFRESH_MS,
  });
}

export function useCancelCustomerOrder() {
  return useMutation({ mutationFn: cancelCustomerOrder });
}

interface OwnOrder {
  id: string;
  /** The day it was sent. All orders are deleted at the end of it. */
  day: string;
}

const isOwnOrders = (value: unknown): value is OwnOrder[] =>
  Array.isArray(value) &&
  value.every(
    (item: Partial<OwnOrder> | null) =>
      typeof item?.id === 'string' && typeof item.day === 'string',
  );

/** The orders that this browser sent today, the newest first. */
export function useOwnOrders() {
  const [stored, store] = useStoredState<OwnOrder[]>(
    'own-print-orders',
    [],
    isOwnOrders,
  );
  const today = shopToday();
  const own = stored.filter((order) => order.day === today);
  return {
    ids: own.map((order) => order.id),
    add: (id: string) => store([{ id, day: today }, ...own]),
    remove: (id: string) => store(own.filter((order) => order.id !== id)),
  };
}

const isId = (value: unknown): value is string => typeof value === 'string';

/** Lets the API count the waiting orders of one browser. */
export function useBrowserId(): string {
  const [first] = useState(() => crypto.randomUUID());
  const [id, store] = useStoredState('print-orders-browser', '', isId);
  if (id === '') store(first);
  return id || first;
}

export type NewOrder = Omit<CreatePrintOrder, 'id'>;

interface Attempt {
  id: string;
  /** What was sent. Another content is another order. */
  content: string;
  uploaded: Set<string>;
}

/**
 * Creates the order, uploads its files one by one, then sends it. Trying again
 * after a failure goes on with the file that failed.
 */
export function useSendOrder() {
  const attempt = useRef<Attempt>(undefined);
  /** From 0 to 1. */
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: async ({
      order,
      contents,
    }: {
      order: NewOrder;
      /** By the ID of the file. */
      contents: ReadonlyMap<string, File>;
    }) => {
      const content = JSON.stringify(order);
      if (attempt.current?.content !== content) {
        if (attempt.current) {
          // Without waiting: if it fails, the API deletes the order later.
          cancelCustomerOrder(attempt.current.id).catch(() => undefined);
        }
        attempt.current = {
          id: crypto.randomUUID(),
          content,
          uploaded: new Set(),
        };
      }
      const { id, uploaded } = attempt.current;
      const total = order.files.reduce((sum, file) => sum + file.size, 0);
      let sent = 0;
      setProgress(0);

      await createCustomerOrder({ id, ...order });
      for (const file of order.files) {
        if (!uploaded.has(file.id)) {
          const before = sent;
          await uploadFile(id, file.id, contents.get(file.id)!, (bytes) =>
            setProgress(Math.min((before + bytes) / total, 1)),
          );
          uploaded.add(file.id);
        }
        sent += file.size;
        setProgress(sent / total);
      }
      const result = await sendCustomerOrder(id);
      attempt.current = undefined;
      return result;
    },
  });
  return { ...mutation, progress };
}

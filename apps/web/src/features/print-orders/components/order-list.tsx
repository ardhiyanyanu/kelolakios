import type { PrintOrderStatus, PrintOrderSummary } from '@kelolakios/shared';
import { FileInputIcon } from 'lucide-react';
import { useState } from 'react';
import { ListRow, RowList } from '@/components/list-row';
import { ErrorText, QueryContent } from '@/components/query-content';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/lib/format';
import { useMovePrintOrder, usePrintOrders } from '../hooks/use-print-orders';
import { DeleteOrderDialog } from './delete-order-dialog';
import { STATUS_LABELS, STATUS_TONES } from './labels';
import { OrderDetails } from './order-details';

/** What needs work comes first. */
const ORDER: PrintOrderStatus[] = ['waiting', 'taken', 'done'];

export function OrderList() {
  return (
    <QueryContent query={usePrintOrders()}>
      {(orders) =>
        orders.length === 0 ? (
          <p className="text-muted-foreground">
            Belum ada pesanan cetak hari ini.
          </p>
        ) : (
          <Orders orders={orders} />
        )
      }
    </QueryContent>
  );
}

function Orders({ orders }: { orders: PrintOrderSummary[] }) {
  // By ID, so that the open order follows its changes.
  const [openId, setOpenId] = useState<string>();
  const [deleting, setDeleting] = useState<PrintOrderSummary>();
  const take = useMovePrintOrder();
  // An order that waits cannot be opened: the user must take it first.
  const open = orders.find(
    (order) => order.id === openId && order.status !== 'waiting',
  );
  const sorted = ORDER.flatMap((status) =>
    orders.filter((order) => order.status === status),
  );

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: `${open.number} · ${open.customerName}`,
          content: (
            <OrderDetails order={open} onDelete={() => setDeleting(open)} />
          ),
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      <p className="text-muted-foreground">
        Ambil pesanan hanya kalau pelanggan di toko menyebutkan nomornya.
      </p>
      <ErrorText error={take.error} />
      <RowList>
        {sorted.map((order) => (
          <ListRow
            key={order.id}
            icon={FileInputIcon}
            tone={STATUS_TONES[order.status]}
            title={`${order.number} · ${order.customerName}`}
            detail={[
              formatTime(order.sentAt),
              `${order.fileCount} file`,
              order.takenBy,
            ]
              .filter(Boolean)
              .join(' · ')}
            status={
              <StatusLabel tone={STATUS_TONES[order.status]}>
                {STATUS_LABELS[order.status]}
              </StatusLabel>
            }
            faded={order.status === 'done'}
            chosen={order.id === open?.id}
            {...(order.status === 'waiting'
              ? {
                  actions: (
                    <>
                      <Button
                        className="h-11"
                        aria-label={`Ambil ${order.number}`}
                        disabled={take.isPending}
                        onClick={() =>
                          take.mutate(
                            { id: order.id, status: 'taken' },
                            { onSuccess: () => setOpenId(order.id) },
                          )
                        }
                      >
                        Ambil
                      </Button>
                      <Button
                        variant="outline"
                        className="h-11"
                        aria-label={`Hapus ${order.number}`}
                        onClick={() => setDeleting(order)}
                      >
                        Hapus
                      </Button>
                    </>
                  ),
                }
              : { onOpen: () => setOpenId(order.id) })}
          />
        ))}
      </RowList>
      {deleting && (
        <DeleteOrderDialog
          order={deleting}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </SplitView>
  );
}

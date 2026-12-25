import type { PrintOrderSummary } from '@kelolakios/shared';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useDeletePrintOrder } from '../hooks/use-print-orders';

export function DeleteOrderDialog({
  order,
  onClose,
}: {
  order: PrintOrderSummary;
  onClose: () => void;
}) {
  const remove = useDeletePrintOrder();

  return (
    <Modal title={`Hapus pesanan ${order.number}?`} onClose={onClose}>
      <p>
        Pesanan {order.customerName} dan {order.fileCount} filenya dihapus
        selamanya.
      </p>
      <ErrorText error={remove.error} />
      <Button
        variant="destructive"
        className="h-11"
        disabled={remove.isPending}
        onClick={() => remove.mutate(order.id, { onSuccess: onClose })}
      >
        Hapus
      </Button>
    </Modal>
  );
}

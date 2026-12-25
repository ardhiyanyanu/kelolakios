import type { PrintFile, PrintOrderSummary } from '@kelolakios/shared';
import { DownloadIcon } from 'lucide-react';
import { Detail, Details } from '@/components/details';
import { ErrorText, QueryContent } from '@/components/query-content';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatFileSize, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  printFileUrl,
  useMovePrintOrder,
  usePrintOrder,
} from '../hooks/use-print-orders';
import {
  COLOUR_LABELS,
  PAPER_LABELS,
  SIDES_LABELS,
  STATUS_LABELS,
} from './labels';

/** Of an order that is taken or done. */
export function OrderDetails({
  order,
  onDelete,
}: {
  order: PrintOrderSummary;
  onDelete: () => void;
}) {
  const move = useMovePrintOrder();

  return (
    <>
      <QueryContent query={usePrintOrder(order.id)}>
        {(details) => (
          <>
            <Details>
              <Detail label="Status">{STATUS_LABELS[order.status]}</Detail>
              <Detail label="Diambil oleh">{order.takenBy}</Detail>
              <Detail label="Dikirim">{formatTime(order.sentAt)}</Detail>
              {details.phone && (
                <Detail label="Telepon">{details.phone}</Detail>
              )}
            </Details>
            {details.note && (
              <div>
                <h3 className="font-semibold">Catatan</h3>
                <p className="break-words whitespace-pre-wrap">
                  {details.note}
                </p>
              </div>
            )}
            <ul className="flex flex-col gap-2" aria-label="File">
              {details.files.map((file) => (
                <FileItem key={file.id} orderId={order.id} file={file} />
              ))}
            </ul>
          </>
        )}
      </QueryContent>
      <ErrorText error={move.error} />
      <div className="flex flex-wrap gap-2">
        {order.status === 'taken' && (
          <>
            <Button
              className="h-11"
              disabled={move.isPending}
              onClick={() => move.mutate({ id: order.id, status: 'done' })}
            >
              Selesai
            </Button>
            <Button
              variant="outline"
              className="h-11"
              disabled={move.isPending}
              onClick={() => move.mutate({ id: order.id, status: 'waiting' })}
            >
              Kembalikan ke antrean
            </Button>
          </>
        )}
        <Button variant="outline" className="h-11" onClick={onDelete}>
          Hapus
        </Button>
      </div>
    </>
  );
}

function FileItem({ orderId, file }: { orderId: string; file: PrintFile }) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border p-3">
      <p className="font-medium break-words">
        {file.name}{' '}
        <span className="font-normal text-muted-foreground">
          {formatFileSize(file.size)}
        </span>
      </p>
      <p>
        <strong>{file.copies} rangkap</strong> · {COLOUR_LABELS[file.colour]} ·{' '}
        {PAPER_LABELS[file.paper]} · {file.paperSize} ·{' '}
        {SIDES_LABELS[file.sides]}
      </p>
      <a
        href={printFileUrl(orderId, file.id)}
        download={file.name}
        aria-label={`Unduh ${file.name}`}
        className={cn(buttonVariants({ variant: 'outline' }), 'h-11')}
      >
        <DownloadIcon aria-hidden /> Unduh
      </a>
    </li>
  );
}

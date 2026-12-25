import type { Sale } from '@kelolakios/shared';
import { PrinterIcon } from 'lucide-react';
import { Detail, Details } from '@/components/details';
import { EnteredBy } from '@/components/entered-by';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { describeClicks, useMachines } from '@/features/machines';
import { describeOptions } from '@/features/price-list';
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format';

export const saleStatus = (sale: Sale) =>
  sale.void ? (
    <StatusLabel tone="red">Dibatalkan</StatusLabel>
  ) : (
    <StatusLabel tone="green">Lunas</StatusLabel>
  );

/** A Sale can be read, printed and voided. It is never edited or deleted. */
export function SaleDetails({
  sale,
  onReceipt,
  onVoid,
}: {
  sale: Sale;
  onReceipt: () => void;
  onVoid: () => void;
}) {
  const machines = useMachines().data ?? [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {saleStatus(sale)}
        <span className="text-muted-foreground">
          {formatDateTime(sale.createdAt)}
          <EnteredBy username={sale.enteredBy} />
        </span>
      </div>
      {sale.void && (
        <p className="break-words text-destructive">
          Dibatalkan {formatDateTime(sale.void.createdAt)}
          <EnteredBy username={sale.void.enteredBy} />: {sale.void.reason}
        </p>
      )}
      <ul className="divide-y border-y">
        {sale.lines.map((line, i) => (
          <li key={i} className="flex gap-3 py-2">
            <div className="min-w-0 flex-1 break-words">
              <p className="font-medium">{line.name}</p>
              <p className="text-muted-foreground">
                {[
                  describeOptions(line.options),
                  `${formatNumber(line.quantity)} × ${formatRupiah(line.unitPrice)}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {line.machine && (
                <p className="text-muted-foreground">
                  {describeClicks(machines, line.machine)}
                </p>
              )}
            </div>
            <span className="tabular-nums">{formatRupiah(line.total)}</span>
          </li>
        ))}
      </ul>
      <Details>
        {sale.discount > 0 && (
          <>
            <Detail label="Subtotal">{formatRupiah(sale.subtotal)}</Detail>
            <Detail label="Diskon">
              {formatRupiah(-sale.discount)}
              {sale.discountReason && ` (${sale.discountReason})`}
            </Detail>
          </>
        )}
        <Detail label="Total">
          <strong className="text-xl">{formatRupiah(sale.total)}</strong>
        </Detail>
        <Detail label="Tunai">{formatRupiah(sale.cashReceived)}</Detail>
        <Detail label="Kembali">{formatRupiah(sale.change)}</Detail>
      </Details>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="h-11 flex-1"
          aria-label={`Struk ${sale.number}`}
          onClick={onReceipt}
        >
          <PrinterIcon /> Struk
        </Button>
        {!sale.void && (
          <Button
            variant="outline"
            className="h-11 flex-1 text-destructive"
            aria-label={`Batalkan ${sale.number}`}
            onClick={onVoid}
          >
            Batalkan
          </Button>
        )}
      </div>
    </>
  );
}

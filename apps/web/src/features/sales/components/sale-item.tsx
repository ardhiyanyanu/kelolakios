import type { Sale } from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { Button } from '@/components/ui/button';
import { describeOptions } from '@/features/price-list';
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
  formatTime,
} from '@/lib/format';
import { cn } from '@/lib/utils';

/** A Sale can be read, printed and voided. It is never edited or deleted. */
export function SaleItem({
  sale,
  onReceipt,
  onVoid,
}: {
  sale: Sale;
  onReceipt: () => void;
  onVoid: () => void;
}) {
  return (
    <li className="flex flex-col gap-2 p-3 md:flex-row">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <strong>{sale.number}</strong>
          <span className="text-muted-foreground">
            {formatTime(sale.createdAt)}
            <EnteredBy username={sale.enteredBy} />
          </span>
          <strong className={cn('ml-auto', sale.void && 'line-through')}>
            {formatRupiah(sale.total)}
          </strong>
        </p>
        {sale.void && (
          <p className="text-destructive">
            Dibatalkan {formatDateTime(sale.void.createdAt)}
            <EnteredBy username={sale.void.enteredBy} />: {sale.void.reason}
          </p>
        )}
        <ul className="text-sm text-muted-foreground">
          {sale.lines.map((line, i) => (
            <li key={i} className="break-words">
              {formatNumber(line.quantity)} × {line.name}{' '}
              {describeOptions(line.options)} @{formatRupiah(line.unitPrice)}
            </li>
          ))}
          {sale.discount > 0 && (
            <li className="break-words">
              Diskon {formatRupiah(sale.discount)}
              {sale.discountReason && ` (${sale.discountReason})`}
            </li>
          )}
        </ul>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-11"
          aria-label={`Struk ${sale.number}`}
          onClick={onReceipt}
        >
          Struk
        </Button>
        {!sale.void && (
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Batalkan ${sale.number}`}
            onClick={onVoid}
          >
            Batalkan
          </Button>
        )}
      </div>
    </li>
  );
}

import { isLow, type StockItem } from '@kelolakios/shared';
import { Badge } from '@/components/badge';
import { formatNumber } from '@/lib/format';

/** Such as "480 lembar", with a warning when there is little left. */
export function StockQuantity({ item }: { item: StockItem }) {
  return item.started ? (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <strong className="text-foreground tabular-nums">
        {formatNumber(item.quantity)} {item.unit}
      </strong>
      {isLow(item) && <Badge tone="warning">Stok menipis</Badge>}
    </span>
  ) : (
    <span>Stok awal belum diisi</span>
  );
}

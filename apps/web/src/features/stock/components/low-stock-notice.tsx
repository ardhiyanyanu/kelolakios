import { isLow } from '@kelolakios/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { Link } from 'react-router';
import { useStock } from '../hooks/use-stock';

/** For the top of every screen. Shows nothing while there is enough stock. */
export function LowStockNotice() {
  const low = useStock().data?.filter(isLow) ?? [];
  if (low.length === 0) return null;

  return (
    <Link
      to="/stok"
      title={low.map((item) => item.name).join(', ')}
      className="flex min-h-11 items-center gap-1 tone-orange rounded-full bg-tint px-2.5 text-xs font-semibold text-tone md:min-h-8"
    >
      <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
      {low.length} stok menipis
    </Link>
  );
}

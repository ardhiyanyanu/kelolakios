import { StatusLabel } from '@/components/status-label';
import { formatRupiah } from '@/lib/format';
import { useCurrentCashSession } from '../hooks/use-cash-session';

/** For the top of every screen. */
export function CashSessionStatus() {
  const { data } = useCurrentCashSession();
  if (!data) return null;
  if (!data.session) {
    return <StatusLabel tone="gray">Sesi kas belum dibuka</StatusLabel>;
  }

  return (
    <StatusLabel tone="green">
      <span className="text-right leading-tight max-md:whitespace-normal">
        Sesi kas buka<span className="max-md:hidden"> · </span>
        <br className="md:hidden" />
        <span className="max-md:sr-only">kas seharusnya </span>
        {formatRupiah(data.session.expectedCash)}
      </span>
    </StatusLabel>
  );
}

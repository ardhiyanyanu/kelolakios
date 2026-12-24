import { formatRupiah } from '@/lib/format';
import { useCurrentCashSession } from '../hooks/use-cash-session';

/** For the top of every screen. */
export function CashSessionStatus() {
  const { data } = useCurrentCashSession();
  if (!data) return null;

  return (
    <p className="text-right text-xs text-muted-foreground">
      Sesi kas: <strong>{data.session ? 'Buka' : 'Belum dibuka'}</strong>
      {data.session && (
        <>
          <br />
          Kas seharusnya {formatRupiah(data.session.expectedCash)}
        </>
      )}
    </p>
  );
}

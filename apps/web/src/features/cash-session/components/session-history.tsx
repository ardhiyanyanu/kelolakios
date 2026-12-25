import { type CashSession, shopDay } from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatDay, formatRupiah } from '@/lib/format';
import { useClosedCashSessions } from '../hooks/use-cash-session';
import { describeDifference } from './difference';

/** Closed sessions by day. They can only be read. */
export function SessionHistory() {
  const history = useClosedCashSessions();
  const sessions = history.data?.pages.flatMap((page) => page.sessions) ?? [];
  const days = Map.groupBy(sessions, (session) => shopDay(session.openedAt));

  return (
    <section className="flex flex-col gap-3">
      {history.isPending && <p role="status">Memuat…</p>}
      {history.isSuccess && sessions.length === 0 && (
        <p className="text-muted-foreground">
          Belum ada sesi kas yang ditutup.
        </p>
      )}
      {[...days].map(([day, sessionsOfDay]) => (
        <div key={day}>
          <h2 className="mb-1 font-medium">{formatDay(day)}</h2>
          <ul className="divide-y rounded-xl border">
            {sessionsOfDay.map((session) => (
              <ClosedSession key={session.id} session={session} />
            ))}
          </ul>
        </div>
      ))}
      <ErrorText error={history.error} />
      {(history.hasNextPage || history.isError) && (
        <Button
          variant="outline"
          className="h-11 self-start"
          disabled={history.isFetching}
          onClick={() =>
            void (history.data ? history.fetchNextPage() : history.refetch())
          }
        >
          {history.isError ? 'Coba lagi' : 'Muat lebih banyak'}
        </Button>
      )}
    </section>
  );
}

function ClosedSession({ session }: { session: CashSession }) {
  if (!session.closed) return null;
  const { closedAt, closedBy, countedCash, difference } = session.closed;

  return (
    <li className="p-3">
      <p className="text-sm text-muted-foreground">
        Dibuka {formatDateTime(session.openedAt)}
        <EnteredBy username={session.openedBy} />
        <br />
        Ditutup {formatDateTime(closedAt)}
        <EnteredBy username={closedBy} />
      </p>
      <dl className="mt-1 grid grid-cols-2 gap-x-4 md:grid-cols-4">
        <Figure label="Kas awal">{formatRupiah(session.openingCash)}</Figure>
        <Figure label="Seharusnya">{formatRupiah(session.expectedCash)}</Figure>
        <Figure label="Dihitung">{formatRupiah(countedCash)}</Figure>
        <Figure label="Selisih">{describeDifference(difference)}</Figure>
      </dl>
    </li>
  );
}

function Figure({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

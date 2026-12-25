import { type CashSession, shopDay } from '@kelolakios/shared';
import { WalletIcon } from 'lucide-react';
import { useState } from 'react';
import { Detail, Details } from '@/components/details';
import { EnteredBy } from '@/components/entered-by';
import { ListRow, RowList } from '@/components/list-row';
import { ErrorText } from '@/components/query-content';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import {
  formatDateTime,
  formatDay,
  formatRupiah,
  formatTime,
} from '@/lib/format';
import type { Tone } from '@/lib/tone';
import { useClosedCashSessions } from '../hooks/use-cash-session';
import { describeDifference } from './difference';

/** Closed sessions by day. They can only be read. */
export function SessionHistory() {
  const [openId, setOpenId] = useState<string>();
  const history = useClosedCashSessions();
  const sessions = history.data?.pages.flatMap((page) => page.sessions) ?? [];
  const open = sessions.find((session) => session.id === openId);
  const days = Map.groupBy(sessions, (session) => shopDay(session.openedAt));

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: formatDay(shopDay(open.openedAt)),
          content: <SessionDetails session={open} />,
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {history.isPending && <p role="status">Memuat…</p>}
      {history.isSuccess && sessions.length === 0 && (
        <p className="text-muted-foreground">
          Belum ada sesi kas yang ditutup.
        </p>
      )}
      {[...days].map(([day, sessionsOfDay]) => (
        <div key={day}>
          <h2 className="mb-1 font-medium">{formatDay(day)}</h2>
          <RowList>
            {sessionsOfDay.map(({ id, openedAt, openedBy, closed }) => {
              const difference = closed?.difference ?? 0;
              const tone = differenceTone(difference);
              return (
                <ListRow
                  key={id}
                  icon={WalletIcon}
                  tone={tone}
                  title={`${formatTime(openedAt)} – ${closed ? formatTime(closed.closedAt) : ''}`}
                  detail={
                    openedBy && <>Dibuka oleh {openedBy}</>
                  }
                  status={
                    <StatusLabel tone={tone}>
                      {describeDifference(difference)}
                    </StatusLabel>
                  }
                  value={closed && formatRupiah(closed.countedCash)}
                  valueDetail="dihitung"
                  chosen={id === openId}
                  onOpen={() => setOpenId(id)}
                />
              );
            })}
          </RowList>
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
    </SplitView>
  );
}

function SessionDetails({ session }: { session: CashSession }) {
  if (!session.closed) return null;
  const { closedAt, closedBy, countedCash, difference } = session.closed;

  return (
    <Details>
      <Detail label="Dibuka">
        {formatDateTime(session.openedAt)}
        <EnteredBy username={session.openedBy} />
      </Detail>
      <Detail label="Ditutup">
        {formatDateTime(closedAt)}
        <EnteredBy username={closedBy} />
      </Detail>
      <Detail label="Kas awal">{formatRupiah(session.openingCash)}</Detail>
      <Detail label="Seharusnya">{formatRupiah(session.expectedCash)}</Detail>
      <Detail label="Dihitung">{formatRupiah(countedCash)}</Detail>
      <Detail label="Selisih">
        <strong>{describeDifference(difference)}</strong>
      </Detail>
    </Details>
  );
}

function differenceTone(difference: number): Tone {
  if (difference === 0) return 'green';
  return difference < 0 ? 'red' : 'orange';
}

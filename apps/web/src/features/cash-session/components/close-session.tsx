import type { CashSession } from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { CloseSessionForm } from './close-session-form';

export function CloseSession({
  session,
  onClosed,
}: {
  session: CashSession;
  onClosed: (session: CashSession) => void;
}) {
  return (
    <div className="flex max-w-md flex-col gap-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border bg-card p-4">
        <dt>Dibuka</dt>
        <dd className="text-right">
          {formatDateTime(session.openedAt)}
          <EnteredBy username={session.openedBy} />
        </dd>
        <dt>Kas awal</dt>
        <dd className="text-right">{formatRupiah(session.openingCash)}</dd>
      </dl>
      <CloseSessionForm session={session} onClosed={onClosed} />
    </div>
  );
}

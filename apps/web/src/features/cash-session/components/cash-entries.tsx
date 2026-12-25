import type { CurrentCashSession } from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { formatRupiah, formatTime } from '@/lib/format';
import { CashEntryForm } from './cash-entry-form';

/** Adds a cash-in or cash-out, and lists those of the open session. */
export function CashEntries({
  entries,
}: {
  entries: CurrentCashSession['entries'];
}) {
  return (
    <div className="grid max-w-4xl items-start gap-4 md:grid-cols-2">
      <CashEntryForm />
      <section className="rounded-xl border bg-card p-4">
        <h2 className="mb-2 font-bold">Kas masuk dan keluar sesi ini</h2>
        {entries.length === 0 ? (
          <p className="text-muted-foreground">Belum ada.</p>
        ) : (
          <ul className="divide-y">
            {entries.map((entry) => (
              <li key={entry.id} className="flex gap-3 py-3">
                <span>{formatTime(entry.createdAt)}</span>
                <span className="min-w-0 flex-1 break-words">
                  {entry.kind === 'cash-in' ? 'Kas masuk' : 'Kas keluar'}
                  {entry.note && ` · ${entry.note}`}
                  <EnteredBy username={entry.enteredBy} />
                </span>
                <span>{formatRupiah(entry.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

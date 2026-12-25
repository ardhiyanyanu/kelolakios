import type { MeterReading } from '@kelolakios/shared';
import { EnteredBy } from '@/components/entered-by';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { COUNTER_LABELS } from './counter-labels';

/** One reading, and where the clicks since the one before went. */
export function ReadingItem({
  reading,
  canVoid,
  canConfirm,
  onVoid,
  onWaste,
}: {
  reading: MeterReading;
  canVoid: boolean;
  canConfirm: boolean;
  onVoid: () => void;
  onWaste: () => void;
}) {
  const { use, wastedSheets } = reading;
  const time = formatDateTime(reading.createdAt);

  return (
    <li className="flex flex-col gap-1 py-3">
      <p className="text-muted-foreground">
        {time}
        <EnteredBy username={reading.enteredBy} />
      </p>
      <p className={cn('flex flex-wrap gap-x-3', reading.void && 'line-through')}>
        {reading.values.map(({ counter, value }) => (
          <span key={counter}>
            {counter !== 'total' && `${COUNTER_LABELS[counter]} `}
            <strong className="tabular-nums">{formatNumber(value)}</strong>
          </span>
        ))}
      </p>
      {reading.isReset && <p>Penghitung direset.</p>}
      {reading.void && (
        <p className="break-words text-destructive">
          Dibatalkan {formatDateTime(reading.void.createdAt)}
          <EnteredBy username={reading.void.enteredBy} />: {reading.void.reason}
        </p>
      )}
      {use && (
        <dl className="grid grid-cols-4 gap-2 rounded-lg bg-muted p-2">
          <Figure label="Klik">{use.clicks}</Figure>
          <Figure label="Terjual">{use.sold}</Figure>
          <Figure label="Desain">{use.jobs}</Figure>
          <Figure label="Terbuang">{use.waste}</Figure>
        </dl>
      )}
      {use && use.waste < 0 && (
        <p className="text-muted-foreground">
          Yang terjual lebih banyak daripada klik mesin. Periksa angka ini, atau
          jumlah klik layanan di menu Harga.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {use &&
          (wastedSheets === null ? (
            <StatusLabel tone="orange">Kertas belum dikonfirmasi</StatusLabel>
          ) : (
            <StatusLabel tone="green">
              {formatNumber(wastedSheets)} lembar terbuang
            </StatusLabel>
          ))}
        {use && canConfirm && (
          <Button
            variant={wastedSheets === null ? 'default' : 'outline'}
            className="h-11"
            aria-label={`${wastedSheets === null ? 'Konfirmasi' : 'Ubah'} kertas terbuang ${time}`}
            onClick={onWaste}
          >
            {wastedSheets === null ? 'Konfirmasi' : 'Ubah'}
          </Button>
        )}
        {!reading.void && canVoid && (
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Batalkan angka ${time}`}
            onClick={onVoid}
          >
            Batalkan
          </Button>
        )}
      </div>
    </li>
  );
}

function Figure({ label, children }: { label: string; children: number }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-bold tabular-nums">{formatNumber(children)}</dd>
    </div>
  );
}

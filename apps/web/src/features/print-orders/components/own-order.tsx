import type { CustomerOrder } from '@kelolakios/shared';
import { type ReactNode, useState } from 'react';
import { ErrorText, QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { type Tone, TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';
import {
  useCancelCustomerOrder,
  useCustomerOrder,
} from '../hooks/use-customer-orders';
import { STATUS_TONES } from './labels';

/** An order that this customer sent. Follows what the operator does with it. */
export function OwnOrder({
  id,
  onRemove,
}: {
  id: string;
  /** It is cancelled, or the customer has read that it was deleted. */
  onRemove: () => void;
}) {
  return (
    <QueryContent query={useCustomerOrder(id)}>
      {(order) =>
        order === null ? (
          <Card tone="gray">
            <p>Pesanan ini sudah dihapus. Silakan tanya operator.</p>
            <Button variant="outline" className="h-11" onClick={onRemove}>
              Tutup
            </Button>
          </Card>
        ) : (
          <Card
            tone={
              order.status === 'uploading' ? 'gray' : STATUS_TONES[order.status]
            }
          >
            <p className="text-5xl font-bold text-tone">{order.number}</p>
            <p className="text-lg">{message(order)}</p>
            {order.status === 'waiting' && (
              <CancelButton id={id} onCancelled={onRemove} />
            )}
          </Card>
        )
      }
    </QueryContent>
  );
}

function message({ status, number }: CustomerOrder): ReactNode {
  switch (status) {
    case 'uploading':
      return 'Pesanan ini belum selesai dikirim.';
    case 'waiting':
      return (
        <>
          Sebutkan nomor <strong>{number}</strong> ke operator untuk mulai
          dikerjakan.
        </>
      );
    case 'taken':
      return `Pesanan ${number} sedang dikerjakan.`;
    case 'done':
      return `Pesanan ${number} selesai. Silakan bayar di kasir.`;
  }
}

function Card({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      className={cn(
        TONES[tone],
        'flex flex-col items-center gap-3 rounded-xl bg-tint p-6 text-center',
      )}
    >
      {children}
    </section>
  );
}

/** Asks once more, because the files have to be sent again. */
function CancelButton({
  id,
  onCancelled,
}: {
  id: string;
  onCancelled: () => void;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const cancel = useCancelCustomerOrder();

  if (!isAsking) {
    return (
      <Button
        variant="outline"
        className="h-11"
        onClick={() => setIsAsking(true)}
      >
        Batalkan pesanan
      </Button>
    );
  }
  return (
    <>
      <ErrorText error={cancel.error} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="destructive"
          className="h-11"
          disabled={cancel.isPending}
          onClick={() => cancel.mutate(id, { onSuccess: onCancelled })}
        >
          Ya, batalkan
        </Button>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => setIsAsking(false)}
        >
          Tidak
        </Button>
      </div>
    </>
  );
}

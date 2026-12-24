import { type Sale, voidSaleSchema } from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/format';
import { useVoidSale } from '../hooks/use-sales';

export function VoidDialog({
  sale,
  onClose,
}: {
  sale: Sale;
  onClose: () => void;
}) {
  // Made once, so that a double click makes one Void.
  const [id] = useState(() => crypto.randomUUID());
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const save = useVoidSale();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = voidSaleSchema.safeParse({ id, reason });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) {
      save.mutate({ saleId: sale.id, ...parsed.data }, { onSuccess: onClose });
    }
  }

  return (
    <Modal title={`Batalkan transaksi ${sale.number}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p>
          Kembalikan {formatRupiah(sale.total)} kepada pelanggan. Uang ini
          keluar dari sesi kas yang sedang terbuka.
        </p>
        <Field label="Alasan">
          <Input
            className="h-11"
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
          />
        </Field>
        <ErrorText error={invalid ?? save.error} />
        <Button
          type="submit"
          variant="destructive"
          className="h-11"
          disabled={save.isPending}
        >
          Batalkan transaksi
        </Button>
      </form>
    </Modal>
  );
}

import type { Sale } from '@kelolakios/shared';
import { VoidForm } from '@/components/void-form';
import { formatRupiah } from '@/lib/format';
import { useVoidSale } from '../hooks/use-sales';

export function VoidDialog({
  sale,
  onClose,
}: {
  sale: Sale;
  onClose: () => void;
}) {
  const save = useVoidSale();

  return (
    <VoidForm
      title={`Batalkan transaksi ${sale.number}`}
      action="Batalkan transaksi"
      isPending={save.isPending}
      error={save.error}
      onSubmit={(input) =>
        save.mutate({ saleId: sale.id, ...input }, { onSuccess: onClose })
      }
      onClose={onClose}
    >
      Kembalikan {formatRupiah(sale.total)} kepada pelanggan. Uang ini keluar
      dari sesi kas yang sedang terbuka, dan stoknya kembali.
    </VoidForm>
  );
}

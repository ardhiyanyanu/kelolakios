import type { Sale } from '@kelolakios/shared';
import { Modal } from '@/components/modal';
import { PrintPreview } from '@/components/print-preview';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useShopDetails } from '@/features/auth';
import { formatRupiah } from '@/lib/format';
import { Receipt } from './receipt';

/** A preview of the receipt, with the button that prints it. */
export function ReceiptDialog({
  sale,
  closeLabel,
  onClose,
}: {
  sale: Sale;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <Modal title="Struk" onClose={onClose}>
      <p className="text-base">
        Kembali <strong>{formatRupiah(sale.change)}</strong>
      </p>
      <QueryContent query={useShopDetails()}>
        {(shop) => (
          <PrintPreview phoneNote="Struk dicetak dari PC, di Daftar Transaksi.">
            <Receipt sale={sale} shop={shop} />
          </PrintPreview>
        )}
      </QueryContent>
      <Button variant="outline" className="h-11" onClick={onClose}>
        {closeLabel}
      </Button>
    </Modal>
  );
}

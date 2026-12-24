import type { Sale } from '@kelolakios/shared';
import { useRef } from 'react';
import { Modal } from '@/components/modal';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useShopDetails } from '@/features/auth';
import { formatRupiah } from '@/lib/format';
import { PrintArea } from './print-area';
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
  const printArea = useRef<PrintArea>(null);

  return (
    <Modal title="Struk" onClose={onClose}>
      <p className="text-base">
        Kembali <strong>{formatRupiah(sale.change)}</strong>
      </p>
      <QueryContent query={useShopDetails()}>
        {(shop) => (
          <>
            <div className="justify-self-center border p-2">
              <Receipt sale={sale} shop={shop} />
            </div>
            <PrintArea ref={printArea}>
              <Receipt sale={sale} shop={shop} />
            </PrintArea>
            <Button
              autoFocus
              className="hidden h-11 md:flex"
              onClick={() => printArea.current?.print()}
            >
              Cetak
            </Button>
            <p className="text-center text-muted-foreground md:hidden">
              Struk dicetak dari PC, di Daftar Transaksi.
            </p>
          </>
        )}
      </QueryContent>
      <Button variant="outline" className="h-11" onClick={onClose}>
        {closeLabel}
      </Button>
    </Modal>
  );
}

import type { Sale, ShopDetails } from '@kelolakios/shared';
import {
  ReceiptPaper,
  ReceiptRow as Row,
  ReceiptRule as Rule,
} from '@/components/receipt-paper';
import { describeOptions } from '@/features/price-list';
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format';

export function Receipt({ sale, shop }: { sale: Sale; shop: ShopDetails }) {
  return (
    <ReceiptPaper shop={shop}>
      <p>No. {sale.number}</p>
      <p>{formatDateTime(sale.createdAt)}</p>
      {sale.void && <p className="font-bold">DIBATALKAN</p>}
      <Rule />
      {sale.lines.map((line, i) => (
        <div key={i} className="mb-1">
          <p>{line.name}</p>
          <p>{describeOptions(line.options)}</p>
          <Row
            label={`${formatNumber(line.quantity)} x ${formatNumber(line.unitPrice)}`}
          >
            {formatNumber(line.total)}
          </Row>
        </div>
      ))}
      <Rule />
      {sale.discount > 0 && (
        <>
          <Row label="Subtotal">{formatRupiah(sale.subtotal)}</Row>
          <Row label="Diskon">{formatRupiah(-sale.discount)}</Row>
        </>
      )}
      <div className="text-sm font-bold">
        <Row label="TOTAL">{formatRupiah(sale.total)}</Row>
      </div>
      <Row label="Tunai">{formatRupiah(sale.cashReceived)}</Row>
      <Row label="Kembali">{formatRupiah(sale.change)}</Row>
    </ReceiptPaper>
  );
}

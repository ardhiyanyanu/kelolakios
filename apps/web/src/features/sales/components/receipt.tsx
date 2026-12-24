import type { Sale, ShopDetails } from '@kelolakios/shared';
import type { ReactNode } from 'react';
import { describeOptions } from '@/features/price-list';
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format';

/** As wide as a 58 mm printer can print, which is 48 mm. */
export function Receipt({ sale, shop }: { sale: Sale; shop: ShopDetails }) {
  return (
    <div className="w-[48mm] bg-white text-[11px] leading-tight break-words text-black">
      <div className="text-center">
        <p className="text-sm font-bold">{shop.name}</p>
        <p>{shop.address}</p>
        <p>{shop.phone}</p>
      </div>
      <Rule />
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
      <Rule />
      <p className="text-center">Terima kasih</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="flex justify-between gap-2">
      <span>{label}</span>
      <span>{children}</span>
    </p>
  );
}

const Rule = () => <hr className="my-1 border-t border-dashed border-black" />;

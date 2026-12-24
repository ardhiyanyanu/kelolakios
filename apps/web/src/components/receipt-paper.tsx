import type { ShopDetails } from '@kelolakios/shared';
import type { ReactNode } from 'react';

/** As wide as a 58 mm printer can print, which is 48 mm. */
export function ReceiptPaper({
  shop,
  children,
}: {
  shop: ShopDetails;
  children: ReactNode;
}) {
  return (
    <div className="w-[48mm] bg-white text-[11px] leading-tight break-words text-black">
      <div className="text-center">
        <p className="text-sm font-bold">{shop.name}</p>
        <p>{shop.address}</p>
        <p>{shop.phone}</p>
      </div>
      <ReceiptRule />
      {children}
      <ReceiptRule />
      <p className="text-center">Terima kasih</p>
    </div>
  );
}

export function ReceiptRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <p className="flex justify-between gap-2">
      <span>{label}</span>
      <span>{children}</span>
    </p>
  );
}

export const ReceiptRule = () => (
  <hr className="my-1 border-t border-dashed border-black" />
);

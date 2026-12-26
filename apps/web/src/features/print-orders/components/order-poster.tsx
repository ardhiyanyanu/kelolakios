import { QRCodeSVG } from 'qrcode.react';
import { PrintPreview } from '@/components/print-preview';
import { QueryContent } from '@/components/query-content';
import { useShopDetails } from '@/features/auth';

/** The address of the page for customers. Printed on posters: do not change. */
export const ORDER_PATH = '/pesan';

const STEPS = [
  'Pindai kode QR dengan kamera HP.',
  'Pilih file dan cara mencetaknya, lalu kirim.',
  'Sebutkan nomor pesanan ke operator.',
];

export function OrderPoster() {
  const url = window.location.origin + ORDER_PATH;

  return (
    <QueryContent query={useShopDetails()}>
      {(shop) => (
        <div className="flex max-w-sm flex-col gap-4">
          <PrintPreview
            paper="A4"
            phoneNote="Buka halaman ini di PC untuk mencetak poster."
          >
            {/* Sizes follow the width, so the preview looks like the paper. */}
            <div className="@container w-full bg-white text-center text-black">
              <p className="text-[5cqw] font-medium break-words">{shop.name}</p>
              <p className="text-[9cqw] leading-tight font-bold">
                Cetak file dari HP
              </p>
              <QRCodeSVG
                value={url}
                level="M"
                marginSize={4}
                title={`Kode QR ${url}`}
                className="mx-auto h-auto w-[75%]"
              />
              <p className="text-[4cqw] font-medium break-all">{url}</p>
              <ol className="mx-auto mt-[4cqw] w-fit list-decimal pl-[5cqw] text-left text-[4cqw]">
                {STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </PrintPreview>
        </div>
      )}
    </QueryContent>
  );
}

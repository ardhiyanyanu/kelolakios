import { type Sale, shopToday } from '@kelolakios/shared';
import { useState } from 'react';
import { Field } from '@/components/field';
import { QueryContent } from '@/components/query-content';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/format';
import { ReceiptDialog } from './receipt-dialog';
import { SaleItem } from './sale-item';
import { VoidDialog } from './void-dialog';
import { useSales } from '../hooks/use-sales';

/** The Sales of a day, to print a receipt again or to Void. */
export function SalesList() {
  const [day, setDay] = useState(shopToday);
  const [opened, setOpened] = useState<{ sale: Sale; as: 'receipt' | 'void' }>();
  const close = () => setOpened(undefined);

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="w-44">
        <Field label="Tanggal">
          <Input
            type="date"
            className="h-11"
            value={day}
            max={shopToday()}
            // Clearing the field gives an empty text, which is not a day.
            onChange={(event) =>
              event.currentTarget.value && setDay(event.currentTarget.value)
            }
          />
        </Field>
      </div>
      <QueryContent query={useSales(day)}>
        {(sales) =>
          sales.length === 0 ? (
            <p className="text-muted-foreground">
              Belum ada transaksi pada tanggal ini.
            </p>
          ) : (
            <>
              <p>
                {sales.filter((sale) => !sale.void).length} transaksi, total{' '}
                <strong>
                  {formatRupiah(
                    sales.reduce(
                      (sum, sale) => sum + (sale.void ? 0 : sale.total),
                      0,
                    ),
                  )}
                </strong>
                , tanpa yang dibatalkan.
              </p>
              <ul className="divide-y rounded-xl border">
                {sales.map((sale) => (
                  <SaleItem
                    key={sale.id}
                    sale={sale}
                    onReceipt={() => setOpened({ sale, as: 'receipt' })}
                    onVoid={() => setOpened({ sale, as: 'void' })}
                  />
                ))}
              </ul>
            </>
          )
        }
      </QueryContent>
      {opened?.as === 'receipt' && (
        <ReceiptDialog sale={opened.sale} closeLabel="Tutup" onClose={close} />
      )}
      {opened?.as === 'void' && (
        <VoidDialog sale={opened.sale} onClose={close} />
      )}
    </div>
  );
}

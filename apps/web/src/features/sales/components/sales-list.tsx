import { type Sale, shopToday } from '@kelolakios/shared';
import { ReceiptTextIcon } from 'lucide-react';
import { useState } from 'react';
import { EnteredBy } from '@/components/entered-by';
import { Field } from '@/components/field';
import { ListRow, RowList } from '@/components/list-row';
import { QueryContent } from '@/components/query-content';
import { SplitView } from '@/components/split-view';
import { SummaryCard, SummaryCards } from '@/components/summary-card';
import { Input } from '@/components/ui/input';
import { formatNumber, formatRupiah, formatTime } from '@/lib/format';
import { useSales } from '../hooks/use-sales';
import { ReceiptDialog } from './receipt-dialog';
import { SaleDetails, saleStatus } from './sale-details';
import { VoidDialog } from './void-dialog';

/** The Sales of a day, to print a receipt again or to Void. */
export function SalesList() {
  const [day, setDay] = useState(shopToday);

  return (
    <div className="flex max-w-6xl flex-col gap-4">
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
            <SalesOfDay sales={sales} />
          )
        }
      </QueryContent>
    </div>
  );
}

function SalesOfDay({ sales }: { sales: Sale[] }) {
  const [openId, setOpenId] = useState<string>();
  const [dialog, setDialog] = useState<'receipt' | 'void'>();
  const closeDialog = () => setDialog(undefined);
  const open = sales.find((sale) => sale.id === openId);
  const valid = sales.filter((sale) => !sale.void);

  return (
    <>
      <SummaryCards>
        <SummaryCard label="Penjualan" tone="blue">
          {formatRupiah(valid.reduce((sum, sale) => sum + sale.total, 0))}
        </SummaryCard>
        <SummaryCard label="Transaksi" tone="green">
          {formatNumber(valid.length)}
        </SummaryCard>
        <SummaryCard label="Dibatalkan" tone="red">
          {formatNumber(sales.length - valid.length)}
        </SummaryCard>
      </SummaryCards>
      <SplitView
        panel={
          open && {
            id: open.id,
            title: open.number,
            content: (
              <SaleDetails
                sale={open}
                onReceipt={() => setDialog('receipt')}
                onVoid={() => setDialog('void')}
              />
            ),
          }
        }
        onClose={() => setOpenId(undefined)}
      >
        <RowList>
          {sales.map((sale) => (
            <ListRow
              key={sale.id}
              icon={ReceiptTextIcon}
              tone={sale.void ? 'red' : 'blue'}
              title={sale.lines
                .map((line) => `${line.name} ×${formatNumber(line.quantity)}`)
                .join(', ')}
              detail={
                <>
                  {sale.number} · {formatTime(sale.createdAt)}
                  <EnteredBy username={sale.enteredBy} />
                </>
              }
              status={saleStatus(sale)}
              value={formatRupiah(sale.total)}
              faded={sale.void !== null}
              chosen={sale.id === openId}
              onOpen={() => setOpenId(sale.id)}
            />
          ))}
        </RowList>
      </SplitView>
      {open && dialog === 'receipt' && (
        <ReceiptDialog sale={open} closeLabel="Tutup" onClose={closeDialog} />
      )}
      {open && dialog === 'void' && (
        <VoidDialog sale={open} onClose={closeDialog} />
      )}
    </>
  );
}

import { useState } from 'react';
import { Notice } from '@/components/notice';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { OrderForm } from '../components/order-form';
import { OwnOrder } from '../components/own-order';
import { useOrderPageInfo, useOwnOrders } from '../hooks/use-customer-orders';

/** For customers, on their own phone and without signing in. */
export function CustomerOrderPage() {
  const own = useOwnOrders();
  const [isAdding, setIsAdding] = useState(false);
  const info = useOrderPageInfo();
  // The form stays when the shop closes, so that nothing typed is lost.
  const [wasOpen, setWasOpen] = useState(false);
  if (info.data?.open && !wasOpen) setWasOpen(true);
  const showsForm = isAdding || own.ids.length === 0;

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col gap-4 p-4">
      <QueryContent query={info}>
        {({ shopName, open }) => (
          <>
            <header>
              <p className="font-medium break-words text-muted-foreground">
                {shopName}
              </p>
              <h1 className="text-2xl font-bold">Pesanan Cetak</h1>
            </header>
            {!showsForm &&
              own.ids.map((id) => (
                <OwnOrder key={id} id={id} onRemove={() => own.remove(id)} />
              ))}
            {!open && (
              <Notice>
                Toko sedang tutup. Pesanan bisa dikirim saat toko buka.
              </Notice>
            )}
            {showsForm && wasOpen && (
              <OrderForm
                onSent={(id) => {
                  own.add(id);
                  setIsAdding(false);
                }}
              />
            )}
            {own.ids.length > 0 && (showsForm || open) && (
              <Button
                variant="outline"
                className="h-11"
                onClick={() => setIsAdding(!isAdding)}
              >
                {showsForm ? 'Kembali ke pesanan saya' : 'Kirim pesanan lain'}
              </Button>
            )}
          </>
        )}
      </QueryContent>
    </main>
  );
}

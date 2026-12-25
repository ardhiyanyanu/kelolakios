import { useState } from 'react';
import { TabBar } from '@/components/tab-bar';
import { OrderList } from '../components/order-list';
import { OrderPoster } from '../components/order-poster';

const TABS = [
  { id: 'orders', label: 'Pesanan' },
  { id: 'poster', label: 'Poster QR' },
] as const;

export function PrintOrdersPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('orders');

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Pesanan Cetak</h1>
      <TabBar
        label="Bagian pesanan cetak"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />
      {tab === 'orders' && <OrderList />}
      {tab === 'poster' && <OrderPoster />}
    </div>
  );
}

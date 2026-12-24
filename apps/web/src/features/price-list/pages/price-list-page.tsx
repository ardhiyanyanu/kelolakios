import { useState } from 'react';
import { QueryContent } from '@/components/query-content';
import { TabBar } from '@/components/tab-bar';
import { GoodsList } from '../components/goods-list';
import { ServiceList } from '../components/service-list';
import { usePriceList } from '../hooks/use-price-list';

const TABS = [
  { id: 'services', label: 'Layanan' },
  { id: 'goods', label: 'Barang' },
] as const;

export function PriceListPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('services');

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Daftar Harga</h1>
      <TabBar
        label="Bagian daftar harga"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />
      <QueryContent query={usePriceList()}>
        {(priceList) =>
          tab === 'services' ? (
            <ServiceList services={priceList.services} />
          ) : (
            <GoodsList goods={priceList.goods} />
          )
        }
      </QueryContent>
    </div>
  );
}

import { useState } from 'react';
import { QueryContent } from '@/components/query-content';
import { TabBar } from '@/components/tab-bar';
import { CategoryList } from '../components/category-list';
import { GoodsList } from '../components/goods-list';
import { ServiceList } from '../components/service-list';
import { usePriceList } from '../hooks/use-price-list';

const TABS = [
  { id: 'services', label: 'Layanan' },
  { id: 'goods', label: 'Barang' },
  { id: 'categories', label: 'Kategori' },
] as const;

export function PriceListPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('services');

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Daftar Harga</h1>
      <TabBar
        label="Bagian daftar harga"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />
      <QueryContent query={usePriceList()}>
        {(priceList) => (
          <>
            {tab === 'services' && <ServiceList {...priceList} />}
            {tab === 'goods' && <GoodsList {...priceList} />}
            {tab === 'categories' && <CategoryList priceList={priceList} />}
          </>
        )}
      </QueryContent>
    </div>
  );
}

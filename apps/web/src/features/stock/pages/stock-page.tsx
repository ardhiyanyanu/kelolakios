import { QueryContent } from '@/components/query-content';
import { StockList } from '../components/stock-list';
import { useStock } from '../hooks/use-stock';

export function StockPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Stok</h1>
      <QueryContent query={useStock()}>
        {(items) => <StockList items={items} />}
      </QueryContent>
    </div>
  );
}

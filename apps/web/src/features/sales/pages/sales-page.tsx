import { Link } from 'react-router';
import { SalesList } from '../components/sales-list';

/** For when no Cash Session is open; otherwise the counter has a tab for this. */
export function SalesPage() {
  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Daftar Transaksi</h1>
        <Link
          to="/"
          className="flex min-h-11 items-center font-medium text-primary"
        >
          Kasir
        </Link>
      </div>
      <SalesList />
    </div>
  );
}

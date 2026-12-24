import { QueryContent } from '@/components/query-content';
import { ShopDetailsForm } from '../components/shop-details-form';
import { useShopDetails } from '../hooks/use-shop-details';

export function ShopDetailsPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Data Toko</h1>
      <p className="mt-1 mb-4 text-muted-foreground">
        Dicetak di bagian atas struk.
      </p>
      <QueryContent query={useShopDetails()}>
        {(details) => <ShopDetailsForm details={details} />}
      </QueryContent>
    </>
  );
}

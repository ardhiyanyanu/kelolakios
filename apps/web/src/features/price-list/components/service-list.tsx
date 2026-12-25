import type { Service, ServiceVariant } from '@kelolakios/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatNumber, formatRupiah } from '@/lib/format';
import { useAccess } from '@/lib/access';
import { useSaveService } from '../hooks/use-price-list';
import { describeOptions } from './option-labels';
import { PriceListItem } from './price-list-item';
import { PricePreview } from './price-preview';
import { ServiceFormDialog } from './service-form-dialog';

export function ServiceList({ services }: { services: Service[] }) {
  const [editing, setEditing] = useState<Service | 'new'>();
  const save = useSaveService(false);
  const canChange = useAccess()('price-list', 'write');

  return (
    <>
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setEditing('new')}>
          Tambah layanan
        </Button>
      )}
      {services.length === 0 && (
        <p className="text-muted-foreground">Belum ada layanan.</p>
      )}
      <ul className="divide-y rounded-xl border empty:hidden">
        {services.map((service) => (
          <PriceListItem
            key={service.id}
            name={service.name}
            retired={service.retired}
            canChange={canChange}
            busy={save.isPending}
            error={save.variables?.id === service.id ? save.error : null}
            onEdit={() => setEditing(service)}
            onRetire={(retired) => save.mutate({ ...service, retired })}
          >
            {service.variants.map((variant) => (
              <p key={variant.id}>{describePrices(variant)}</p>
            ))}
          </PriceListItem>
        ))}
      </ul>
      <PricePreview services={services.filter((s) => !s.retired)} />
      {editing && (
        <ServiceFormDialog
          service={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

/** Such as "A4 · Hitam putih: Rp300, 100+ Rp250". */
function describePrices(variant: ServiceVariant): string {
  const options = describeOptions(variant);
  const prices = variant.tiers
    .map(({ minQuantity, unitPrice }) =>
      minQuantity === 1
        ? formatRupiah(unitPrice)
        : `${formatNumber(minQuantity)}+ ${formatRupiah(unitPrice)}`,
    )
    .join(', ');
  return options ? `${options}: ${prices}` : prices;
}

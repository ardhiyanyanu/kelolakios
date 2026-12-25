import type { Category, Service, ServiceVariant } from '@kelolakios/shared';
import { useState } from 'react';
import { Detail, Details } from '@/components/details';
import { ListRow, RowList } from '@/components/list-row';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { describeClicks, useMachines } from '@/features/machines';
import { useAccess } from '@/lib/access';
import { formatNumber, formatRupiah } from '@/lib/format';
import { useSaveService } from '../hooks/use-price-list';
import { categoryMark, NO_CATEGORY } from './category-mark';
import { ItemActions } from './item-actions';
import { describeOptions } from './option-labels';
import { PricePreview } from './price-preview';
import { ServiceFormDialog } from './service-form-dialog';

export function ServiceList({
  services,
  categories,
}: {
  services: Service[];
  categories: Category[];
}) {
  const [openId, setOpenId] = useState<string>();
  const [editing, setEditing] = useState<Service | 'new'>();
  const save = useSaveService(false);
  const canChange = useAccess()('price-list', 'write');
  const open = services.find((service) => service.id === openId);
  const categoryOf = (service: Service) =>
    categories.find((c) => c.id === service.categoryId && !c.retired) ?? null;

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.name,
          content: (
            <>
              <Details>
                <Detail label="Kategori">
                  {categoryOf(open)?.name ?? NO_CATEGORY}
                </Detail>
              </Details>
              <ul className="divide-y">
                {open.variants.map((variant) => (
                  <Variant key={variant.id} variant={variant} />
                ))}
              </ul>
              <ItemActions
                name={open.name}
                retired={open.retired}
                busy={save.isPending}
                error={save.variables?.id === open.id ? save.error : null}
                onEdit={() => setEditing(open)}
                onRetire={(retired) => save.mutate({ ...open, retired })}
              />
            </>
          ),
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setEditing('new')}>
          Tambah layanan
        </Button>
      )}
      {services.length === 0 && (
        <p className="text-muted-foreground">Belum ada layanan.</p>
      )}
      <RowList>
        {services.map((service) => (
          <ListRow
            key={service.id}
            {...categoryMark(categoryOf(service))}
            title={service.name}
            detail={categoryOf(service)?.name ?? NO_CATEGORY}
            status={
              service.retired && (
                <StatusLabel tone="gray">Tidak dijual</StatusLabel>
              )
            }
            value={describeRange(service)}
            chosen={service.id === openId}
            onOpen={() => setOpenId(service.id)}
          />
        ))}
      </RowList>
      <PricePreview services={services.filter((s) => !s.retired)} />
      {editing && (
        <ServiceFormDialog
          service={editing === 'new' ? undefined : editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
        />
      )}
    </SplitView>
  );
}

function Variant({ variant }: { variant: ServiceVariant }) {
  const machines = useMachines().data ?? [];
  return (
    <li className="py-2">
      <p className="font-medium">{describeOptions(variant) || 'Harga'}</p>
      <p className="tabular-nums">
        {variant.tiers
          .map(({ minQuantity, unitPrice }) =>
            minQuantity === 1
              ? formatRupiah(unitPrice)
              : `${formatNumber(minQuantity)}+ ${formatRupiah(unitPrice)}`,
          )
          .join(', ')}
      </p>
      {variant.machine && (
        <p className="text-muted-foreground">
          {describeClicks(machines, variant.machine)}
        </p>
      )}
    </li>
  );
}

/** Such as "Rp250 – Rp1.500". */
function describeRange({ variants }: Service): string {
  const prices = variants.flatMap((v) => v.tiers.map((t) => t.unitPrice));
  const [lowest, highest] = [Math.min(...prices), Math.max(...prices)];
  return lowest === highest
    ? formatRupiah(lowest)
    : `${formatRupiah(lowest)} – ${formatRupiah(highest)}`;
}

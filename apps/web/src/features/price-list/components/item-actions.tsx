import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/lib/access';

/** The buttons that change a Service or Goods item. Kasir does not see them. */
export function ItemActions({
  name,
  retired,
  busy,
  error,
  onEdit,
  onRetire,
}: {
  name: string;
  retired: boolean;
  busy: boolean;
  error: unknown;
  onEdit: () => void;
  onRetire: (retired: boolean) => void;
}) {
  if (!useAccess()('price-list', 'write')) return null;
  const retireLabel = retired ? 'Jual lagi' : 'Berhenti jual';

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" aria-label={`Ubah ${name}`} onClick={onEdit}>
          Ubah
        </Button>
        <Button
          variant="outline"
          className="h-11"
          disabled={busy}
          aria-label={`${retireLabel} ${name}`}
          onClick={() => onRetire(!retired)}
        >
          {retireLabel}
        </Button>
      </div>
      <ErrorText error={error} />
    </>
  );
}

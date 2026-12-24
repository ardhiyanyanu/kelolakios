import { optionsKey } from '@kelolakios/shared';
import { NumberInput } from '@/components/number-input';
import { Select } from '@/components/select';
import { Button } from '@/components/ui/button';
import { useStock } from '@/features/stock';
import { combinations, type ServiceForm } from '../hooks/service-form';
import { describeOptions } from './option-labels';

/** What one unit of each combination takes from the stock. */
export function MaterialTable({
  form,
  onChange,
}: {
  form: ServiceForm;
  onChange: (part: Partial<ServiceForm>) => void;
}) {
  const { materialIds, materialUses } = form;
  const materials = (useStock().data ?? []).filter(
    (item) => item.kind === 'material',
  );
  const unused = materials.filter(
    (item) => !item.retired && !materialIds.includes(item.id),
  );
  const nameOf = (id: string) =>
    materials.find((item) => item.id === id)?.name ?? '…';

  function setUse(key: string, column: number, quantity: number | null) {
    const row = materialIds.map((_, i) => materialUses[key]?.[i] ?? null);
    row[column] = quantity;
    onChange({ materialUses: { ...materialUses, [key]: row } });
  }

  function remove(column: number) {
    onChange({
      materialIds: materialIds.toSpliced(column, 1),
      materialUses: Object.fromEntries(
        Object.entries(materialUses).map(([key, row]) => [
          key,
          row.toSpliced(column, 1),
        ]),
      ),
    });
  }

  /** A new Material is mostly used once by everything, such as paper. */
  function add(id: string) {
    onChange({
      materialIds: [...materialIds, id],
      materialUses: Object.fromEntries(
        combinations(form).map((options) => {
          const key = optionsKey(options);
          return [
            key,
            [...materialIds.map((_, i) => materialUses[key]?.[i] ?? null), 1],
          ];
        }),
      ),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Bahan yang dipakai</p>
      <p className="text-xs text-muted-foreground">
        Jumlah untuk satu lembar atau satuan yang dijual. Stoknya berkurang saat
        terjual. Kosongkan kalau tidak memakai bahan itu.
      </p>
      {materialIds.length > 0 && (
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1">
            <thead>
              <tr>
                <td />
                {materialIds.map((id) => (
                  <th key={id} className="min-w-24 text-right text-sm">
                    {nameOf(id)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {combinations(form).map((options) => {
                const key = optionsKey(options);
                const label = describeOptions(options) || 'Semua';
                return (
                  <tr key={key}>
                    <th className="pr-2 text-left font-normal">{label}</th>
                    {materialIds.map((id, column) => (
                      <td key={id}>
                        <NumberInput
                          aria-label={`${nameOf(id)} untuk ${label}`}
                          value={materialUses[key]?.[column] ?? null}
                          onValueChange={(use) => setUse(key, column, use)}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td />
                {materialIds.map((id, column) => (
                  <td key={id} className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11"
                      aria-label={`Hapus bahan ${nameOf(id)}`}
                      onClick={() => remove(column)}
                    >
                      Hapus
                    </Button>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {unused.length > 0 ? (
        <Select
          aria-label="Tambah bahan"
          className="max-w-60"
          value=""
          onChange={(event) => add(event.currentTarget.value)}
        >
          <option value="">Tambah bahan…</option>
          {unused.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      ) : (
        materials.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Belum ada bahan. Tambahkan di menu Stok.
          </p>
        )
      )}
    </div>
  );
}

import type { Category } from '@kelolakios/shared';
import { Field } from '@/components/field';
import { Select } from '@/components/select';
import { NO_CATEGORY } from './category-mark';

export function CategorySelect({
  categories,
  value,
  onChange,
}: {
  categories: Category[];
  value: string | null;
  onChange: (categoryId: string | null) => void;
}) {
  return (
    <Field label="Kategori">
      <Select
        value={value ?? ''}
        onChange={(event) => onChange(event.currentTarget.value || null)}
      >
        <option value="">{NO_CATEGORY}</option>
        {categories
          // A retired one stays where it is already chosen.
          .filter(({ id, retired }) => !retired || id === value)
          .map(({ id, name, retired }) => (
            <option key={id} value={id}>
              {name}
              {retired && ' (tidak dipakai)'}
            </option>
          ))}
      </Select>
    </Field>
  );
}

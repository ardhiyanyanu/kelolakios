import {
  type Category,
  type CategoryColour,
  categoryColourSchema,
  type CategoryIcon,
  categoryIconSchema,
  createCategorySchema,
} from '@kelolakios/shared';
import { CheckIcon } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';
import { useSaveCategory } from '../hooks/use-price-list';
import { CATEGORY_ICONS } from './category-mark';

const COLOUR_LABELS: Record<CategoryColour, string> = {
  blue: 'Biru',
  green: 'Hijau',
  orange: 'Oranye',
  red: 'Merah',
  violet: 'Ungu',
  pink: 'Merah muda',
  teal: 'Toska',
};

/** Without `category`, adds a new one. */
export function CategoryForm({
  category,
  onClose,
}: {
  category?: Category;
  onClose: () => void;
}) {
  // Made once, so that sending the form again does not add a second one.
  const [id] = useState(() => category?.id ?? crypto.randomUUID());
  const [name, setName] = useState(category?.name ?? '');
  const [colour, setColour] = useState<CategoryColour>(
    category?.colour ?? 'violet',
  );
  const [icon, setIcon] = useState<CategoryIcon>(category?.icon ?? 'image');
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveCategory(!category);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createCategorySchema.safeParse({
      id,
      name,
      colour,
      icon,
      retired: category?.retired ?? false,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal
      title={category ? 'Ubah kategori' : 'Tambah kategori'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nama">
          <Input
            className="h-11"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </Field>
        <div role="group" aria-label="Warna">
          <p className="mb-1 text-sm font-medium">Warna</p>
          <div className="flex flex-wrap gap-2">
            {categoryColourSchema.options.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={COLOUR_LABELS[option]}
                aria-pressed={option === colour}
                title={COLOUR_LABELS[option]}
                className={cn(
                  TONES[option],
                  'grid size-11 place-items-center rounded-lg bg-tone text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                )}
                onClick={() => setColour(option)}
              >
                {option === colour && <CheckIcon aria-hidden />}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Ikon">
          <p className="mb-1 text-sm font-medium">Ikon</p>
          <div className={cn(TONES[colour], 'flex flex-wrap gap-2')}>
            {categoryIconSchema.options.map((option) => {
              const { icon: Icon, label } = CATEGORY_ICONS[option];
              return (
                <ChoiceButton
                  key={option}
                  chosen={option === icon}
                  aria-label={label}
                  title={label}
                  className="size-11 text-tone"
                  onClick={() => setIcon(option)}
                >
                  <Icon aria-hidden className="size-5" />
                </ChoiceButton>
              );
            })}
          </div>
        </div>
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

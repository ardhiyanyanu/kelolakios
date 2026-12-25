import type { Category } from '@kelolakios/shared';
import { categoryMark, NO_CATEGORY } from '@/features/price-list';
import { TONES } from '@/lib/tone';
import { cn } from '@/lib/utils';

/** Pressing a block shows only its items. Pressing it again shows all. */
export function CategoryBlocks({
  categories,
  chosenId,
  onChoose,
}: {
  /** `null` stands for the items without a Category. */
  categories: (Category | null)[];
  /** `undefined`: none is chosen. */
  chosenId: string | null | undefined;
  onChoose: (id: string | null | undefined) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Kategori"
      className="grid grid-cols-2 gap-2 md:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]"
    >
      {categories.map((category) => {
        const id = category?.id ?? null;
        const { icon: Icon, tone } = categoryMark(category);
        const isChosen = id === chosenId;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isChosen}
            className={cn(
              TONES[tone],
              'flex min-h-12 items-center gap-2 rounded-xl bg-tone px-3 py-1.5 text-left leading-tight font-semibold text-white outline-none md:min-h-16',
              'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2',
              isChosen && 'ring-3 ring-tone ring-offset-2',
            )}
            onClick={() => onChoose(isChosen ? undefined : id)}
          >
            <Icon aria-hidden className="size-5 shrink-0" />
            <span className="min-w-0 break-words">
              {category?.name ?? NO_CATEGORY}
            </span>
          </button>
        );
      })}
    </div>
  );
}

import type { Category } from '@kelolakios/shared';
import {
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { ToneIcon } from '@/components/tone-icon';
import { Input } from '@/components/ui/input';
import { categoryMark } from '@/features/price-list';
import { defaultLine, type Item, type OrderLine, search } from '../hooks/order';
import { CategoryBlocks } from './category-blocks';
import { ItemOptions } from './item-options';

/** Search, Categories, tiles and the options of the picked item. */
export function ItemChooser({
  categories,
  items,
  searchRef,
  onAdd,
}: {
  /** `null` stands for the items without a Category. */
  categories: (Category | null)[];
  items: Item[];
  searchRef: RefObject<HTMLInputElement | null>;
  onAdd: (line: OrderLine) => void;
}) {
  const [text, setText] = useState('');
  const [pickedId, setPickedId] = useState<string>();
  /** `undefined`: the items of every Category are shown. */
  const [categoryId, setCategoryId] = useState<string | null>();
  const quantityRef = useRef<HTMLInputElement>(null);
  const optionsRef = useRef<HTMLElement>(null);

  // The options are below the tiles, which can fill the screen.
  useEffect(() => {
    optionsRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [pickedId]);

  // Forgets a Category that was retired or that has nothing left to sell.
  const isChosen = categories.some((c) => (c?.id ?? null) === categoryId);
  const isTyping = text.trim() !== '';
  const { quantity, matches } = search(
    // Typing looks in every Category.
    isChosen && !isTyping
      ? items.filter((item) => (item.category?.id ?? null) === categoryId)
      : items,
    text,
  );
  const picked = items.find((item) => item.id === pickedId);

  useEffect(() => {
    function focusSearch(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement;
      const isTyping = target.closest('input, textarea, [role="dialog"]');
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [searchRef]);

  function addFirstMatch(event: KeyboardEvent) {
    const [first] = matches;
    if (event.key !== 'Enter' || text.trim() === '' || !first) return;
    event.preventDefault();
    onAdd(defaultLine(first, quantity));
    setText('');
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        ref={searchRef}
        type="search"
        aria-label="Cari layanan atau barang"
        placeholder="Cari, atau ketik: 150 fotokopi"
        autoComplete="off"
        className="h-11"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={addFirstMatch}
      />
      {categories.length > 0 && (
        <CategoryBlocks
          categories={categories}
          chosenId={isTyping ? undefined : categoryId}
          onChoose={setCategoryId}
        />
      )}
      {matches.length === 0 ? (
        <p role="status" className="text-muted-foreground">
          {items.length === 0
            ? 'Belum ada layanan atau barang. Isi dulu di menu Harga.'
            : 'Tidak ditemukan.'}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 md:grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]">
          {matches.map((item) => (
            <ChoiceButton
              key={item.id}
              chosen={item.id === pickedId}
              className="h-auto min-h-14 justify-start gap-2 p-2 text-left leading-tight break-words whitespace-normal max-md:flex-col max-md:items-start"
              onClick={() => setPickedId(item.id)}
            >
              <ToneIcon {...categoryMark(item.category)} />
              <span className="min-w-0 max-md:w-full">{item.name}</span>
            </ChoiceButton>
          ))}
        </div>
      )}
      {picked && (
        <section
          ref={optionsRef}
          aria-label={picked.name}
          // Room for the bar at the bottom of a phone.
          className="scroll-mb-4 rounded-xl border bg-card p-4 max-md:scroll-mb-20"
        >
          <h2 className="mb-2 font-bold break-words">{picked.name}</h2>
          <ItemOptions
            // Starts again for another item, and when the price list changes.
            key={`${picked.id} ${picked.kind === 'service' && picked.service.variants.map((v) => v.id).join()}`}
            item={picked}
            initial={defaultLine(picked, 1)}
            action="Tambah"
            quantityRef={quantityRef}
            onSubmit={onAdd}
          />
        </section>
      )}
    </div>
  );
}

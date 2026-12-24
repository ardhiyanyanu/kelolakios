import {
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ChoiceButton } from '@/components/choice-button';
import { Input } from '@/components/ui/input';
import { defaultLine, type Item, type OrderLine, search } from '../hooks/order';
import { ItemOptions } from './item-options';

/** Search, tiles and the options of the picked item. */
export function ItemChooser({
  items,
  searchRef,
  onAdd,
}: {
  items: Item[];
  searchRef: RefObject<HTMLInputElement | null>;
  onAdd: (line: OrderLine) => void;
}) {
  const [text, setText] = useState('');
  const [pickedId, setPickedId] = useState<string>();
  const quantityRef = useRef<HTMLInputElement>(null);
  const { quantity, matches } = search(items, text);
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
              className="h-auto min-h-14 justify-start px-2 text-left break-words whitespace-normal"
              onClick={() => setPickedId(item.id)}
            >
              <span className="min-w-0">{item.name}</span>
            </ChoiceButton>
          ))}
        </div>
      )}
      {picked && (
        <section className="rounded-xl border p-4" aria-label={picked.name}>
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

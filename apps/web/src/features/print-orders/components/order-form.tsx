import {
  createPrintOrderSchema,
  DEFAULT_PRINT_OPTIONS,
  MAX_PRINT_FILES,
  PRINT_FILE_EXTENSIONS,
  printFileSchema,
} from '@kelolakios/shared';
import { PaperclipIcon } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { ErrorText } from '@/components/query-content';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useBrowserId, useSendOrder } from '../hooks/use-customer-orders';
import { FileCard, type FileDraft } from './file-card';

const ACCEPTED = PRINT_FILE_EXTENSIONS.map((ending) => `.${ending}`).join(',');
const orderSchema = createPrintOrderSchema.omit({ id: true });

/** What a customer fills in to have files printed. */
export function OrderForm({ onSent }: { onSent: (id: string) => void }) {
  const browserId = useBrowserId();
  const [customer, setCustomer] = useState({
    customerName: '',
    phone: '',
    note: '',
  });
  const [files, setFiles] = useState<{ draft: FileDraft; content: File }[]>([]);
  const [invalid, setInvalid] = useState<string>();
  const send = useSendOrder();
  const change = (part: Partial<typeof customer>) =>
    setCustomer({ ...customer, ...part });

  function add(chosen: File[]) {
    const problems: string[] = [];
    const added: typeof files = [];
    for (const content of chosen) {
      const draft = {
        id: crypto.randomUUID(),
        name: content.name,
        size: content.size,
        ...DEFAULT_PRINT_OPTIONS,
      };
      const problem = printFileSchema.safeParse(draft).error?.issues[0];
      if (problem) problems.push(`${content.name}: ${problem.message}`);
      else added.push({ draft, content });
    }
    const all = [...files, ...added];
    if (all.length > MAX_PRINT_FILES) {
      problems.push(`Paling banyak ${MAX_PRINT_FILES} file.`);
    }
    setFiles(all.slice(0, MAX_PRINT_FILES));
    setInvalid(problems.join(' ') || undefined);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = orderSchema.safeParse({
      browserId,
      ...customer,
      files: files.map((file) => file.draft),
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (!parsed.success) return;
    send.mutate(
      {
        order: parsed.data,
        contents: new Map(files.map((f) => [f.draft.id, f.content])),
      },
      { onSuccess: (order) => onSent(order.id) },
    );
  }

  return (
    <form onSubmit={submit}>
      <fieldset
        disabled={send.isPending}
        className="flex min-w-0 flex-col gap-4"
      >
        <Field label="Nama">
          <Input
            className="h-11"
            autoComplete="name"
            value={customer.customerName}
            onChange={(event) =>
              change({ customerName: event.currentTarget.value })
            }
          />
        </Field>
        <Field label="Nomor telepon (boleh kosong)">
          <Input
            className="h-11"
            type="tel"
            autoComplete="tel"
            value={customer.phone}
            onChange={(event) => change({ phone: event.currentTarget.value })}
          />
        </Field>
        <Field
          label="File"
          hint={`PDF, Word, Excel, PowerPoint, JPG, atau PNG. Paling banyak ${MAX_PRINT_FILES} file, masing-masing 50 MB.`}
        >
          <input
            type="file"
            multiple
            accept={ACCEPTED}
            className="peer sr-only"
            onChange={(event) => {
              add([...(event.currentTarget.files ?? [])]);
              // So that the same file can be chosen again after removing it.
              event.currentTarget.value = '';
            }}
          />
          {/* The button of the browser is in the language of the phone. */}
          <span
            aria-hidden
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-11 cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:opacity-50',
            )}
          >
            <PaperclipIcon />
            {files.length === 0 ? 'Pilih file' : 'Tambah file'}
          </span>
        </Field>
        {files.length > 0 && (
          <ul className="flex flex-col gap-3" aria-label="File yang dipilih">
            {files.map(({ draft }) => (
              <FileCard
                key={draft.id}
                file={draft}
                onChange={(options) =>
                  setFiles(
                    files.map((file) =>
                      file.draft.id === draft.id
                        ? { ...file, draft: { ...file.draft, ...options } }
                        : file,
                    ),
                  )
                }
                onRemove={() =>
                  setFiles(files.filter((file) => file.draft.id !== draft.id))
                }
              />
            ))}
          </ul>
        )}
        <Field label="Catatan (boleh kosong)">
          <textarea
            rows={3}
            maxLength={500}
            placeholder="Misalnya: halaman 1–5 saja, lalu dijilid"
            className="w-full rounded-lg border border-input p-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            value={customer.note}
            onChange={(event) => change({ note: event.currentTarget.value })}
          />
        </Field>
        <ErrorText error={invalid ?? send.error} />
        {send.isPending && (
          <div className="flex flex-col gap-1">
            <progress
              className="h-2 w-full accent-primary"
              aria-label="Pengiriman file"
              value={send.progress}
            />
            <p>
              Mengirim {formatPercent(Math.floor(send.progress * 100) / 100)}.
              Jangan tutup halaman ini.
            </p>
          </div>
        )}
        <Button type="submit" className="h-12 text-base">
          {send.isPending
            ? 'Mengirim…'
            : send.isError
              ? 'Coba kirim lagi'
              : 'Kirim pesanan'}
        </Button>
      </fieldset>
    </form>
  );
}

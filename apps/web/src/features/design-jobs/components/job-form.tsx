import {
  createDesignJobSchema,
  type DesignJob,
  shopToday,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { NumberInput } from '@/components/number-input';
import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSaveJob } from '../hooks/use-design-jobs';

/** Without `job`, adds a new one. */
export function JobForm({
  job,
  onClose,
}: {
  job?: DesignJob;
  onClose: () => void;
}) {
  // The ID is made once, so that a double click makes one job.
  const [form, setForm] = useState(() => ({
    id: job?.id ?? crypto.randomUUID(),
    customerName: job?.customerName ?? '',
    phone: job?.phone ?? '',
    description: job?.description ?? '',
    price: job?.price ?? null,
    dueDate: job?.dueDate ?? shopToday(),
    fileLink: job?.fileLink ?? '',
  }));
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveJob(!job);
  const change = (part: Partial<typeof form>) => setForm({ ...form, ...part });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createDesignJobSchema.safeParse({
      ...form,
      fileLink: form.fileLink.trim(),
      price: form.price ?? 0,
    });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal
      title={job ? 'Ubah pesanan desain' : 'Pesanan desain baru'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nama pelanggan">
          <Input
            className="h-11"
            value={form.customerName}
            onChange={(event) =>
              change({ customerName: event.currentTarget.value })
            }
          />
        </Field>
        <Field label="Nomor telepon">
          <Input
            type="tel"
            className="h-11"
            value={form.phone}
            onChange={(event) => change({ phone: event.currentTarget.value })}
          />
        </Field>
        <Field label="Yang dipesan (boleh kosong)">
          <Input
            className="h-11"
            placeholder="Misalnya: banner 2 x 1 m"
            value={form.description}
            onChange={(event) =>
              change({ description: event.currentTarget.value })
            }
          />
        </Field>
        <Field label="Harga (Rp)">
          <NumberInput
            value={form.price}
            onValueChange={(price) => change({ price })}
          />
        </Field>
        <Field label="Target selesai">
          <Input
            type="date"
            className="h-11"
            value={form.dueDate}
            onChange={(event) => change({ dueDate: event.currentTarget.value })}
          />
        </Field>
        <Field
          label="Tautan file (boleh kosong)"
          hint="Misalnya tautan Google Drive."
        >
          <Input
            inputMode="url"
            className="h-11"
            value={form.fileLink}
            onChange={(event) =>
              change({ fileLink: event.currentTarget.value })
            }
          />
        </Field>
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

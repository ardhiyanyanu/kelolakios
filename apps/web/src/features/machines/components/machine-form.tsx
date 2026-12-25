import {
  type Counting,
  createMachineSchema,
  type Machine,
} from '@kelolakios/shared';
import { type SubmitEvent, useState } from 'react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { Modal } from '@/components/modal';
import { ErrorText } from '@/components/query-content';
import { Select } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStock } from '@/features/stock';
import { useSaveMachine } from '../hooks/use-machines';

const COUNTING: { value: Counting; label: string }[] = [
  { value: 'by-colour', label: 'Hitam putih dan warna' },
  { value: 'total', label: 'Satu angka total' },
];

/** Without `machine`, adds a new one. */
export function MachineForm({
  machine,
  onClose,
}: {
  machine?: Machine;
  onClose: () => void;
}) {
  // The ID is made once, so that a double click makes one machine.
  const [form, setForm] = useState(() => ({
    id: machine?.id ?? crypto.randomUUID(),
    name: machine?.name ?? '',
    counting: machine?.counting,
    materialId: machine?.materialId ?? '',
    retired: machine?.retired ?? false,
  }));
  const [invalid, setInvalid] = useState<string>();
  const save = useSaveMachine(!machine);
  const materials = (useStock().data ?? []).filter(
    (item) =>
      item.kind === 'material' &&
      (!item.retired || item.id === machine?.materialId),
  );
  const change = (part: Partial<typeof form>) => setForm({ ...form, ...part });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = createMachineSchema.safeParse(form);
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) save.mutate(parsed.data, { onSuccess: onClose });
  }

  return (
    <Modal title={machine ? 'Ubah mesin' : 'Tambah mesin'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nama">
          <Input
            className="h-11"
            placeholder="Misalnya: Canon depan"
            value={form.name}
            onChange={(event) => change({ name: event.currentTarget.value })}
          />
        </Field>
        {!machine && (
          <div className="flex flex-col gap-1">
            <ChoiceGroup
              label="Penghitung di layar mesin"
              options={COUNTING}
              value={form.counting}
              onChange={(counting) => change({ counting })}
            />
            <p className="text-xs text-muted-foreground">
              Tidak bisa diubah nanti.
            </p>
          </div>
        )}
        <Field
          label="Kertas yang biasa dipakai"
          hint={
            materials.length === 0
              ? 'Belum ada bahan. Tambahkan dulu di menu Stok.'
              : 'Kertas terbuang dikurangi dari stok bahan ini.'
          }
        >
          <Select
            value={form.materialId}
            onChange={(event) =>
              change({ materialId: event.currentTarget.value })
            }
          >
            <option value="">Pilih…</option>
            {materials.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <ErrorText error={invalid ?? save.error} />
        <Button type="submit" className="h-11" disabled={save.isPending}>
          Simpan
        </Button>
      </form>
    </Modal>
  );
}

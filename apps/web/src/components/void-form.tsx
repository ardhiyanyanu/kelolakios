import { type VoidInput, voidSchema } from '@kelolakios/shared';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from './field';
import { Modal } from './modal';
import { ErrorText } from './query-content';

/** Asks why a record is cancelled. `children` says what will happen. */
export function VoidForm({
  title,
  action,
  isPending,
  error,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  action: string;
  isPending: boolean;
  error: unknown;
  onSubmit: (input: VoidInput) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  // Made once, so that a double click makes one Void.
  const [id] = useState(() => crypto.randomUUID());
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState<string>();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const parsed = voidSchema.safeParse({ id, reason });
    setInvalid(parsed.error?.issues[0]?.message);
    if (parsed.success) onSubmit(parsed.data);
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p>{children}</p>
        <Field label="Alasan">
          <Input
            className="h-11"
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
          />
        </Field>
        <ErrorText error={invalid ?? error} />
        <Button
          type="submit"
          variant="destructive"
          className="h-11"
          disabled={isPending}
        >
          {action}
        </Button>
      </form>
    </Modal>
  );
}

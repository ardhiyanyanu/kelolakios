import {
  PRINT_COLOURS,
  PRINT_PAPERS,
  PRINT_SIDES,
  PRINT_SIZES,
  type PrintFile,
  type PrintOptions,
} from '@kelolakios/shared';
import { XIcon } from 'lucide-react';
import { ChoiceGroup } from '@/components/choice-group';
import { Field } from '@/components/field';
import { NumberInput } from '@/components/number-input';
import { Button } from '@/components/ui/button';
import { formatFileSize } from '@/lib/format';
import { COLOUR_LABELS, PAPER_LABELS, SIDES_LABELS } from './labels';

/** `copies` is `null` while the customer types it. */
export type FileDraft = Omit<PrintFile, 'copies'> & { copies: number | null };

/** One chosen file, and how to print it. */
export function FileCard({
  file,
  onChange,
  onRemove,
}: {
  file: FileDraft;
  onChange: (options: Partial<Pick<FileDraft, keyof PrintOptions>>) => void;
  onRemove: () => void;
}) {
  return (
    <li
      aria-label={file.name}
      className="flex flex-col gap-3 rounded-xl border bg-card p-3"
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 self-center font-medium break-words">
          {file.name}{' '}
          <span className="text-sm font-normal text-muted-foreground">
            {formatFileSize(file.size)}
          </span>
        </p>
        <Button
          type="button"
          variant="ghost"
          className="-mt-1 -mr-1 size-11"
          aria-label={`Buang ${file.name}`}
          onClick={onRemove}
        >
          <XIcon />
        </Button>
      </div>
      <ChoiceGroup
        label="Warna"
        options={PRINT_COLOURS.map((value) => ({
          value,
          label: COLOUR_LABELS[value],
        }))}
        value={file.colour}
        onChange={(colour) => onChange({ colour })}
      />
      <ChoiceGroup
        label="Kertas"
        options={PRINT_PAPERS.map((value) => ({
          value,
          label: PAPER_LABELS[value],
        }))}
        value={file.paper}
        onChange={(paper) => onChange({ paper })}
      />
      <ChoiceGroup
        label="Ukuran"
        options={PRINT_SIZES.map((value) => ({ value, label: value }))}
        value={file.paperSize}
        onChange={(paperSize) => onChange({ paperSize })}
      />
      <ChoiceGroup
        label="Sisi"
        options={PRINT_SIDES.map((value) => ({
          value,
          label: SIDES_LABELS[value],
        }))}
        value={file.sides}
        onChange={(sides) => onChange({ sides })}
      />
      <Field label="Jumlah rangkap">
        <NumberInput
          className="w-24"
          value={file.copies}
          onValueChange={(copies) => onChange({ copies })}
        />
      </Field>
    </li>
  );
}

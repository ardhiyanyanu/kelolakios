import { ErrorText } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import {
  formatDate,
  formatNumber,
  formatPercent,
  formatRupiah,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AnyReportTable } from '../hooks/report-table';
import { useExportReport } from '../hooks/use-reports';

/** The tables of a report, with the button that saves them for Excel. */
export function ReportView({
  fileName,
  tables,
}: {
  fileName: string;
  tables: AnyReportTable[];
}) {
  const save = useExportReport();

  return (
    <>
      <Button
        variant="outline"
        className="h-11 self-start"
        disabled={save.isPending}
        onClick={() => save.mutate({ fileName, tables })}
      >
        Unduh Excel
      </Button>
      {save.isError && (
        <ErrorText error="File Excel tidak bisa dibuat. Coba lagi." />
      )}
      {tables.map((table) => (
        <Table key={table.title} table={table} />
      ))}
    </>
  );
}

function Table({ table }: { table: AnyReportTable }) {
  const { title, columns, rows, total } = table;
  const isText = (column: number) =>
    columns[column]!.type === 'text' || columns[column]!.type === 'day';
  const cells = (values: AnyReportTable['rows'][number]) =>
    values.map((value, i) => (
      <td
        key={i}
        className={cn(
          'px-3 py-2',
          isText(i) ? 'min-w-24' : 'text-right whitespace-nowrap tabular-nums',
        )}
      >
        {show(value, columns[i]!.type)}
      </td>
    ));

  return (
    <section aria-label={title}>
      <h2 className="mb-1 font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">Belum ada data.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted">
              <tr>
                {columns.map(({ label }, i) => (
                  <th
                    key={label}
                    className={cn(
                      'px-3 py-2 font-medium',
                      isText(i) ? 'text-left' : 'text-right',
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row, i) => (
                <tr key={i}>{cells(row)}</tr>
              ))}
            </tbody>
            {total && (
              <tfoot className="border-t-2 font-bold">
                <tr>{cells(total)}</tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

function show(
  value: string | number | null,
  type: AnyReportTable['columns'][number]['type'],
): string {
  if (value === null) return '–';
  if (typeof value === 'number') {
    if (type === 'percent') return formatPercent(value);
    return type === 'rupiah' ? formatRupiah(value) : formatNumber(value);
  }
  // The total has a word where the rows have a day.
  return type === 'day' && /^\d/.test(value) ? formatDate(value) : value;
}

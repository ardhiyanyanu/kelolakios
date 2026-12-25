/** `percent` is a part of 1. */
export type ExcelValue = string | number | Date | { percent: number } | null;

export interface ExcelSheet {
  name: string;
  headers: string[];
  rows: ExcelValue[][];
  /** The last row, in bold. */
  total?: ExcelValue[];
}

/** Numbers and dates stay numbers and dates, so that they can be summed. */
export async function downloadExcel(fileName: string, sheets: ExcelSheet[]) {
  // Loaded when it is needed: most visits never export anything.
  const { default: writeXlsxFile } = await import(
    'write-excel-file/browser'
  );
  await writeXlsxFile(
    sheets.map(({ name, headers, rows, total }) => ({
      sheet: name,
      columns: headers.map((header, i) => ({
        width: Math.max(
          header.length + 2,
          ...rows.map((row) => Math.min(widthOf(row[i]), 60)),
        ),
      })),
      stickyRowsCount: 1,
      data: [
        headers.map((value) => ({ value, fontWeight: 'bold' as const })),
        ...rows.map((row) => row.map((value) => toCell(value))),
        ...(total ? [total.map((value) => toCell(value, true))] : []),
      ],
    })),
  ).toFile(`${fileName}.xlsx`);
}

const widthOf = (value: ExcelValue | undefined) =>
  typeof value === 'object' && value !== null
    ? 12
    : String(value ?? '').length + 4;

function toCell(value: ExcelValue, bold = false) {
  const style = bold ? { fontWeight: 'bold' as const } : {};
  if (value === null) return null;
  if (typeof value === 'number') return { ...style, value, format: '#,##0' };
  if (typeof value === 'string') return { ...style, value };
  if (value instanceof Date) return { ...style, value, format: 'dd/mm/yyyy' };
  return { ...style, value: value.percent, format: '0.0%' };
}

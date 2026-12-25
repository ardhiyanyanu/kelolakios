import type { ExcelSheet, ExcelValue } from '@/lib/excel';

/** `null`: there is nothing to show, which is not the same as 0. */
type Value = string | number | null;

export interface ReportColumn<Row> {
  label: string;
  /** A day is written as YYYY-MM-DD, and a percentage as a part of 1. */
  type: 'text' | 'number' | 'rupiah' | 'day' | 'percent';
  value: (row: Row) => Value;
}

/** Used for the screen and for Excel, so that the two always agree. */
export interface ReportTable<Row> {
  title: string;
  columns: ReportColumn<Row>[];
  rows: Row[];
  /** The last row, such as the totals. One value for each column. */
  total?: Value[];
}

/** A table of which only the shown values matter. */
export interface AnyReportTable {
  title: string;
  columns: { label: string; type: ReportColumn<never>['type'] }[];
  rows: Value[][];
  total?: Value[];
}

/** Takes the values out of the rows. */
export function toTable<Row>(table: ReportTable<Row>): AnyReportTable {
  return {
    ...table,
    rows: table.rows.map((row) => table.columns.map((c) => c.value(row))),
  };
}

export function toExcelSheet(table: AnyReportTable): ExcelSheet {
  return {
    name: table.title,
    headers: table.columns.map(({ label, type }) =>
      type === 'rupiah' ? `${label} (Rp)` : label,
    ),
    rows: table.rows.map((row) =>
      row.map(
        (value, i): ExcelValue =>
          table.columns[i]?.type === 'day' && typeof value === 'string'
            ? new Date(value)
            : toExcelNumber(value, table.columns[i]?.type),
      ),
    ),
    total: table.total?.map((value, i) =>
      toExcelNumber(value, table.columns[i]?.type),
    ),
  };
}

const toExcelNumber = (
  value: Value,
  type: ReportColumn<never>['type'] | undefined,
): ExcelValue =>
  type === 'percent' && typeof value === 'number' ? { percent: value } : value;

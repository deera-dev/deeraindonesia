import type { ReactNode } from "react";

export interface DenseColumn {
  key: string;
  label: ReactNode;
}

export interface DenseRow {
  key: string;
  label: ReactNode;
  cells: Record<string, ReactNode>;
  tone?: "warning";
}

export interface DenseTableProps {
  caption: string;
  firstLabel: ReactNode;
  columns: DenseColumn[];
  rows: DenseRow[];
  total?: DenseRow;
}

function cell(value: ReactNode) {
  if (value === 0 || value === undefined || value === null) {
    return <span className="text-aurum-text-muted/50">0</span>;
  }
  return value;
}

export function DenseTable({ caption, firstLabel, columns, rows, total }: DenseTableProps) {
  const last = columns.length - 1;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-body text-[15px] tabular-nums text-aurum-text">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[13px] font-bold text-aurum-text-muted">
            <th
              scope="col"
              className="sticky left-0 bg-aurum-surface py-1.5 pr-2 text-left font-bold"
            >
              {firstLabel}
            </th>
            {columns.map((c) => (
              <th key={c.key} scope="col" className="py-1.5 px-1 text-right font-bold">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.key}
              className={`border-t border-aurum-border ${r.tone === "warning" ? "text-aurum-warning" : ""}`}
            >
              <th
                scope="row"
                className="sticky left-0 max-w-[112px] truncate bg-aurum-surface py-2 pr-2 text-left font-semibold"
              >
                {r.label}
              </th>
              {columns.map((c, i) => (
                <td
                  key={c.key}
                  className={`py-2 px-1 text-right ${i === last ? "font-extrabold" : "font-semibold"}`}
                >
                  {cell(r.cells[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr className="border-t-2 border-aurum-text font-extrabold">
              <th
                scope="row"
                className="sticky left-0 bg-aurum-surface py-2 pr-2 text-left font-extrabold"
              >
                {total.label}
              </th>
              {columns.map((c) => (
                <td key={c.key} className="py-2 px-1 text-right">
                  {cell(total.cells[c.key])}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

import type { ReactNode } from "react";

export interface TableColumn<T> {
  key: string;
  label: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  /** 2 and 3 drop out first when the table gets narrow, e.g. beside a detail column. */
  priority?: 1 | 2 | 3;
  /** Long text, such as an address. Wraps first, so the other columns stay on one line. */
  grow?: boolean;
}

export interface TableGroup<T> {
  key: string;
  label: ReactNode;
  aside?: ReactNode;
  rows: T[];
}

export interface DataTableProps<T> {
  caption: string;
  columns: TableColumn<T>[];
  rows?: T[];
  /** Rows under headings, e.g. per month. Use instead of `rows`. */
  groups?: TableGroup<T>[];
  rowKey: (row: T) => string;
  onOpen?: (row: T) => void;
  openLabel?: (row: T) => string;
  /** Rows without a detail return false. */
  canOpen?: (row: T) => boolean;
  /** Buttons at the end of the row. */
  actions?: (row: T) => ReactNode;
  /** Row whose detail is open. */
  selectedKey?: string | null;
  dimmed?: (row: T) => boolean;
  /** Extra attributes for a row, e.g. the anchor a search jumps to. */
  rowProps?: (row: T) => Record<string, string | undefined>;
}

const side = (align?: "left" | "right") => (align === "right" ? "text-right" : "text-left");

/** Rows to compare, for laptop and desktop screens. Phones keep PhotoRow. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  groups,
  rowKey,
  onOpen,
  openLabel,
  canOpen = () => true,
  actions,
  selectedKey,
  dimmed,
  rowProps,
}: DataTableProps<T>) {
  const sections: TableGroup<T>[] = groups ?? [{ key: "all", label: null, rows: rows ?? [] }];
  const span = columns.length + (actions ? 1 : 0);

  return (
    <div className="aurum-table rounded-[22px] bg-aurum-surface">
      <table className="w-full border-collapse font-body text-[15px] tabular-nums text-aurum-text">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[13px] font-bold text-aurum-text-muted">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                data-p={c.priority}
                className={`h-10 px-3 first:pl-4 last:pr-4 font-bold whitespace-nowrap ${side(c.align)}`}
              >
                {c.label}
              </th>
            ))}
            {actions && (
              <th scope="col" className="h-10 pr-4">
                <span className="sr-only">Tindakan</span>
              </th>
            )}
          </tr>
        </thead>
        {sections.map((g) => (
          <tbody key={g.key}>
            {g.label !== null && (
              <tr className="border-t border-aurum-border bg-aurum-surface-raised/60">
                <th
                  scope="rowgroup"
                  colSpan={span}
                  className="px-4 py-2 text-left text-sm font-bold text-aurum-text-muted"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span>{g.label}</span>
                    {g.aside !== undefined && <span className="shrink-0">{g.aside}</span>}
                  </span>
                </th>
              </tr>
            )}
            {g.rows.map((row) => {
              const key = rowKey(row);
              const selected = selectedKey === key;
              const open = onOpen && canOpen(row) ? () => onOpen(row) : undefined;
              return (
                <tr
                  key={key}
                  {...rowProps?.(row)}
                  aria-selected={selected || undefined}
                  onClick={open}
                  className={[
                    "border-t border-aurum-border",
                    open && "cursor-pointer hover:bg-aurum-surface-raised/70",
                    selected && "bg-aurum-accent-soft",
                    dimmed?.(row) && "opacity-60",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {columns.map((c, i) => (
                    <td
                      key={c.key}
                      data-p={c.priority}
                      className={`h-14 px-3 py-1.5 first:pl-4 last:pr-4 font-semibold leading-snug ${side(c.align)}`}
                    >
                      {i === 0 && open ? (
                        <button
                          type="button"
                          aria-label={openLabel?.(row)}
                          onClick={(e) => {
                            e.stopPropagation();
                            open();
                          }}
                          className="block w-full text-left font-extrabold"
                        >
                          {c.cell(row)}
                        </button>
                      ) : c.grow ? (
                        <div className="max-w-[26rem]">{c.cell(row)}</div>
                      ) : (
                        c.cell(row)
                      )}
                    </td>
                  ))}
                  {actions && (
                    <td
                      className="h-14 pl-2 pr-3 py-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/** Photo and code for the first column. */
export function TableItem({
  photo,
  children,
  note,
}: {
  photo?: ReactNode;
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <span className="flex items-center gap-3 min-w-0">
      {photo}
      <span className="min-w-0">
        <span className="block font-extrabold leading-snug">{children}</span>
        {note && (
          <span className="block text-sm font-semibold leading-snug text-aurum-text-muted">
            {note}
          </span>
        )}
      </span>
    </span>
  );
}

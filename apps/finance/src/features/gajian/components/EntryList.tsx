import {
  DataTable,
  OverflowMenu,
  type TableColumn,
  TableItem,
} from "@deera/shared/components/aurum";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { CircleCheck } from "lucide-react";
import { ubahColumn } from "../../../shared/components/ubahColumn";
import { fmtRp } from "../../../shared/lib/format";
import { useGajianLocked } from "../lock";
import EntryCard from "./EntryCard";
import { PAID, TeamList } from "./TeamList";

/** The team page keeps its totals at the right, so its lists only fit a table from here. */
export const TEAM_TABLE_WIDTH = 1340;

interface EntryListProps<T> {
  rows: T[];
  /** Header of the first column. */
  who?: string;
  nama: (r: T) => string;
  /** Second line of the card. */
  sub: (r: T) => string;
  /** What `sub` says, one column each. */
  columns: TableColumn<T>[];
  /** Extra line under the name in the table. */
  note?: (r: T) => string | null;
  onEdit: (r: T) => void;
  onDelete: (id: string) => void;
  /** Adds to this entry without opening it. */
  add?: { label: string; onClick: (r: T) => void };
}

/** Who is in this week's payroll for one team. */
export default function EntryList<T extends { id: string; total_upah: number | null }>({
  rows,
  who = "Nama",
  nama,
  sub,
  columns,
  note,
  onEdit,
  onDelete,
  add,
}: EntryListProps<T>) {
  const wide = useWideScreen(TEAM_TABLE_WIDTH);
  const locked = useGajianLocked();

  if (!wide) {
    return (
      <TeamList title={PAID} count={rows.length}>
        {rows.map((r) => (
          <EntryCard
            key={r.id}
            done
            nama={nama(r)}
            sub={sub(r)}
            amount={r.total_upah}
            onEdit={() => onEdit(r)}
            onDelete={() => onDelete(r.id)}
            add={add && { label: add.label, onClick: () => add.onClick(r) }}
          />
        ))}
      </TeamList>
    );
  }
  return (
    <TeamList title={PAID} count={rows.length} table>
      <DataTable
        caption={PAID}
        rows={rows}
        rowKey={(r) => r.id}
        onOpen={locked ? undefined : onEdit}
        openLabel={(r) => `Ubah ${nama(r)}`}
        columns={[
          {
            key: "nama",
            label: who,
            grow: true,
            cell: (r) => (
              <TableItem
                photo={
                  <CircleCheck
                    size={18}
                    className="shrink-0 text-aurum-success"
                    aria-hidden="true"
                  />
                }
                note={note?.(r)}
              >
                {nama(r)}
              </TableItem>
            ),
          },
          ...columns,
          {
            key: "total",
            label: "Total",
            align: "right",
            cell: (r) => (
              <span className="font-extrabold whitespace-nowrap">{fmtRp(r.total_upah)}</span>
            ),
          },
          ...(locked ? [] : [ubahColumn<T>()]),
        ]}
        actions={
          locked
            ? undefined
            : (r) => (
                <OverflowMenu
                  label={`Menu ${nama(r)}`}
                  items={[
                    ...(add
                      ? [{ key: "tambah", label: add.label, onClick: () => add.onClick(r) }]
                      : []),
                    {
                      key: "hapus",
                      label: "Hapus",
                      destructive: true,
                      onClick: () => onDelete(r.id),
                    },
                  ]}
                />
              )
        }
      />
    </TeamList>
  );
}

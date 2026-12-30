import { DataTable, type TableColumn, TableItem } from "@deera/shared/components/aurum";
import type { HistoryEntry } from "../schema";
import {
  describeHistory,
  formatTime,
  getMeta,
  type HistoryGroup,
  summarizeHistory,
} from "../utils";
import HistoryMenu from "./HistoryMenu";

const COLUMNS: TableColumn<HistoryEntry>[] = [
  {
    key: "jam",
    label: "Jam",
    cell: (item) => <span className="whitespace-nowrap">{formatTime(item.changed_at)}</span>,
  },
  {
    key: "jenis",
    label: "Jenis",
    cell: (item) => {
      const meta = getMeta(item.action);
      return (
        <span
          className={`inline-block px-2 rounded-full border text-sm font-bold whitespace-nowrap ${meta.badgeCls}`}
        >
          {meta.label}
        </span>
      );
    },
  },
  {
    key: "kode",
    label: "Kode",
    cell: (item) => {
      const { title, sub } = describeHistory(item);
      return (
        <span className="block min-w-[130px] max-w-[260px]">
          <TableItem note={sub}>{title}</TableItem>
        </span>
      );
    },
  },
  {
    key: "perubahan",
    label: "Perubahan",
    priority: 2,
    grow: true,
    cell: (item) => summarizeHistory(item),
  },
  {
    key: "siapa",
    label: "Siapa",
    priority: 2,
    cell: (item) => <span className="whitespace-nowrap">{item.user_name}</span>,
  },
];

export default function HistoryTable({
  groups,
  deleting,
  selectedId,
  onOpen,
  onDelete,
}: {
  groups: HistoryGroup[];
  deleting: Record<string, boolean>;
  selectedId?: string | null;
  onOpen: (item: HistoryEntry) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <DataTable
      caption="Riwayat perubahan"
      columns={COLUMNS}
      groups={groups.map((g) => ({
        key: g.key,
        label: g.label,
        aside: `${g.items.length} perubahan`,
        rows: g.items,
      }))}
      rowKey={(item) => item.id}
      selectedKey={selectedId}
      dimmed={(item) => !!deleting[item.id]}
      onOpen={onOpen}
      canOpen={(item) => describeHistory(item).hasDiff}
      openLabel={(item) => `${formatTime(item.changed_at)}, ${describeHistory(item).title}`}
      actions={(item) => (
        <HistoryMenu item={item} deleting={!!deleting[item.id]} onDelete={onDelete} />
      )}
    />
  );
}

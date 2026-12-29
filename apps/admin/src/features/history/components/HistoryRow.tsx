import { OverflowMenu, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { historyName } from "@deera/shared/lib/productHistory";
import type { HistoryEntry, HistorySnapshot } from "../schema";
import { formatTime, getMeta, summarizeHistory } from "../utils";

export default function HistoryRow({
  item,
  deleting,
  onOpen,
  onDelete,
}: {
  item: HistoryEntry;
  deleting: boolean;
  onOpen: (item: HistoryEntry) => void;
  onDelete: (id: string) => void;
}) {
  const meta = getMeta(item.action);
  const snapshot = item.snapshot as HistorySnapshot | null;
  const hasDiff = !!(item.before_snapshot || item.snapshot);
  const isPelanggan = item.action?.startsWith("pelanggan-");
  const title = isPelanggan ? item.nama || snapshot?.nama || "Tanpa nama" : item.kode;
  const sub = isPelanggan
    ? [snapshot?.no_hp, snapshot?.alamat].filter(Boolean).join(" · ")
    : historyName(item);
  const summary = summarizeHistory(item);

  return (
    <PhotoRow
      showPhoto={false}
      dimmed={deleting}
      title={title}
      onOpen={hasDiff ? () => onOpen(item) : undefined}
      aside={
        hasDiff ? (
          <span className="text-sm text-aurum-accent underline underline-offset-4">Lihat</span>
        ) : undefined
      }
      action={
        <OverflowMenu
          label={`Menu entri ${title}`}
          items={
            deleting
              ? []
              : [
                  {
                    key: "hapus",
                    label: "Hapus entri",
                    destructive: true,
                    onClick: () => onDelete(item.id),
                  },
                ]
          }
        />
      }
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 my-0.5">
        <span
          className={`inline-block px-2 rounded-full border font-body text-sm font-bold ${meta.badgeCls}`}
        >
          {meta.label}
        </span>
        <span
          data-testid="history-who"
          className="font-body text-sm font-bold tabular-nums text-aurum-text"
        >
          {[item.user_name, formatTime(item.changed_at)].filter(Boolean).join(" · ")}
        </span>
      </span>
      {sub && <RowMeta>{sub}</RowMeta>}
      {summary && (
        <span data-testid="history-detail">
          <RowMeta tone="strong">{summary}</RowMeta>
        </span>
      )}
    </PhotoRow>
  );
}

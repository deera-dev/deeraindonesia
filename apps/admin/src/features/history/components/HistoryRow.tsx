import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { HistoryEntry } from "../schema";
import { describeHistory, formatTime, getMeta, summarizeHistory } from "../utils";
import HistoryMenu from "./HistoryMenu";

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
  const { title, sub, hasDiff } = describeHistory(item);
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
      action={<HistoryMenu item={item} deleting={deleting} onDelete={onDelete} />}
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

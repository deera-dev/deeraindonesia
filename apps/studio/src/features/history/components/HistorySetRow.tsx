import { CheckCircle2 } from "lucide-react";
import { Badge } from "../../../shared/components/ui/Badge";
import { cn } from "../../../shared/lib/utils";
import {
  coverImage,
  displayLabel,
  formatDate,
  type GenerationSet,
  STATUS_LABELS,
  STATUS_TONE,
} from "../hooks";

interface Props {
  set: GenerationSet;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function HistorySetRow({ set, selected, onSelect }: Props) {
  const cover = coverImage(set);
  const label = displayLabel(set);
  return (
    <button
      type="button"
      onClick={() => onSelect(set.id)}
      aria-pressed={selected}
      className={cn(
        "flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors",
        selected
          ? "border-gold/60 bg-gold/5"
          : "border-border bg-surface hover:border-border-strong",
      )}
    >
      <div className="h-14 w-11 shrink-0 overflow-hidden rounded bg-surface-2">
        {cover && (
          <img
            src={cover}
            loading="lazy"
            decoding="async"
            alt={label}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-text">{label}</div>
        <div className="text-xs text-text-faint">{formatDate(set.created_at)}</div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <Badge tone={STATUS_TONE[set.status]}>{STATUS_LABELS[set.status]}</Badge>
        {set.published_at && (
          <CheckCircle2 aria-label="Sudah dipublish" className="h-3.5 w-3.5 text-success" />
        )}
      </div>
    </button>
  );
}

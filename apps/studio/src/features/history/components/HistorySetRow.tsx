import { Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { Badge } from "../../../shared/components/ui/Badge";
import {
  coverImage,
  displayLabel,
  formatDate,
  type GenerationSet,
  STATUS_LABELS,
  STATUS_TONE,
} from "../hooks";

export function HistorySetRow({ set }: { set: GenerationSet }) {
  const cover = coverImage(set);
  const label = displayLabel(set);
  return (
    <Link
      to="/hasil-foto/$setId"
      params={{ setId: set.id }}
      className="flex items-center gap-3 rounded-lg border border-border bg-surface p-2.5 text-left transition-colors hover:border-border-strong"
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
          <CheckCircle2
            aria-label="Sudah terpasang di katalog"
            className="h-3.5 w-3.5 text-success"
          />
        )}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-text-faint" aria-hidden="true" />
    </Link>
  );
}

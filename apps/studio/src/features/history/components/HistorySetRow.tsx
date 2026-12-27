import { Badge } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, ImageIcon } from "lucide-react";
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
      className="flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] bg-aurum-surface p-2 text-left transition-transform active:scale-[0.98]"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[var(--radius-sm)] bg-aurum-bg">
        {cover ? (
          <img
            src={cover}
            loading="lazy"
            decoding="async"
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <ImageIcon
            className="absolute inset-0 m-auto h-6 w-6 text-aurum-text-muted"
            aria-hidden="true"
          />
        )}
        {set.published_at && (
          <span className="absolute right-2 top-2 rounded-full bg-aurum-lime p-1 text-aurum-on-tile">
            <CheckCircle2 aria-label="Sudah terpasang di katalog" className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="min-w-0 px-1 pb-1">
        <div className="truncate text-sm font-bold text-aurum-text">{label}</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
          <span className="text-xs text-aurum-text-muted">{formatDate(set.created_at)}</span>
          <Badge status={STATUS_TONE[set.status]}>{STATUS_LABELS[set.status]}</Badge>
        </div>
      </div>
    </Link>
  );
}

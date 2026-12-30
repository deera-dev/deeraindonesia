import type { ReactNode } from "react";
import { cldUrl } from "../../lib/cloudinary";

export interface PhotoRowProps {
  photo?: string | null;
  title: ReactNode;
  /** Short text right after the title, e.g. a size. */
  note?: ReactNode;
  /** Lines under the title. Use RowMeta for each line. */
  children?: ReactNode;
  /** Text at the right edge, e.g. a total. */
  aside?: ReactNode;
  /** Exactly one control for the next step. */
  action?: ReactNode;
  /** Small count on the photo corner. */
  badge?: ReactNode;
  /** Content under the row, inside the same card. */
  footer?: ReactNode;
  selected?: boolean;
  /** Turns the row into a toggle; screen readers hear its state. */
  pressed?: boolean;
  dimmed?: boolean;
  onOpen?: () => void;
  openLabel?: string;
  /** Set false for lists without photos (people, bills). */
  showPhoto?: boolean;
  compact?: boolean;
  className?: string;
}

const TONE = {
  muted: "text-aurum-text-muted",
  strong: "text-aurum-text",
  warning: "text-aurum-warning",
  danger: "text-aurum-danger",
  success: "text-aurum-success",
};

export function RowMeta({
  tone = "muted",
  truncate,
  children,
}: {
  tone?: keyof typeof TONE;
  truncate?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`block font-body text-sm font-semibold leading-snug ${TONE[tone]} ${truncate ? "truncate lg:whitespace-normal lg:line-clamp-2" : ""}`}
    >
      {children}
    </span>
  );
}

export function PhotoThumb({
  photo,
  badge,
  compact,
  tiny,
}: {
  photo?: string | null;
  badge?: ReactNode;
  compact?: boolean;
  /** For table rows. */
  tiny?: boolean;
}) {
  const box = tiny
    ? "w-[34px] h-11 rounded-[10px]"
    : compact
      ? "w-10 h-[52px] rounded-xl"
      : "w-[52px] h-[68px] rounded-[15px]";
  return (
    <span
      className={`relative block shrink-0 overflow-hidden bg-aurum-surface-raised ${box}`}
      aria-hidden="true"
    >
      {photo && (
        <img
          src={cldUrl(photo, { width: 120, height: 156, crop: "fill" })}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
      )}
      {badge !== undefined && badge !== null && badge !== false && (
        <span className="absolute right-0 bottom-0 min-w-[22px] px-1 rounded-tl-[10px] bg-aurum-accent text-aurum-on-accent text-center font-body text-[13px] font-extrabold leading-[22px] tabular-nums">
          {badge}
        </span>
      )}
    </span>
  );
}

export function PhotoRow({
  photo,
  title,
  note,
  children,
  aside,
  action,
  badge,
  footer,
  selected,
  pressed,
  dimmed,
  onOpen,
  openLabel,
  showPhoto = true,
  compact,
  className,
}: PhotoRowProps) {
  const body = (
    <>
      {showPhoto && <PhotoThumb photo={photo} badge={badge} compact={compact} />}
      <span className="flex-1 min-w-0">
        <span className="block font-body text-base font-extrabold leading-snug tabular-nums text-aurum-text break-words">
          {title}
          {note && (
            <span className="ml-1.5 text-sm font-semibold text-aurum-text-muted">{note}</span>
          )}
        </span>
        {children}
      </span>
      {aside && (
        <span className="shrink-0 text-right font-body text-base font-extrabold tabular-nums text-aurum-text">
          {aside}
        </span>
      )}
    </>
  );
  const inner = "flex-1 min-w-0 flex items-center gap-3 text-left";
  return (
    <article
      className={[
        "p-2.5 rounded-[22px] bg-aurum-surface",
        selected && "ring-2 ring-aurum-accent",
        dimmed && "opacity-60",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-center gap-2">
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label={openLabel}
            aria-pressed={pressed}
            className={`${inner} min-h-11`}
          >
            {body}
          </button>
        ) : (
          <div className={inner}>{body}</div>
        )}
        {action && <div className="shrink-0 flex items-center gap-1">{action}</div>}
      </div>
      {footer}
    </article>
  );
}

export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={[
        "grid grid-cols-1 gap-2 lg:grid-cols-[repeat(auto-fill,minmax(330px,1fr))] items-start",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function GroupLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1 pt-3 pb-1.5 font-body text-sm font-bold text-aurum-text-muted">
      <h2>{children}</h2>
      {aside !== undefined && <span className="shrink-0 tabular-nums">{aside}</span>}
    </div>
  );
}

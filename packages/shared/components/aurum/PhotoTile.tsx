import type { ReactNode } from "react";
import { cldUrl } from "../../lib/cloudinary";

export interface PhotoTileProps {
  photo?: string | null;
  title: ReactNode;
  meta?: ReactNode;
  /** Number or short word at the top right, e.g. pieces in the cart. */
  count?: ReactNode;
  /** One short label at the top left, e.g. "Baru". */
  label?: ReactNode;
  /** Control placed on the photo corner, outside the main button. */
  corner?: ReactNode;
  selected?: boolean;
  pressed?: boolean;
  dimmed?: boolean;
  onOpen?: () => void;
  openLabel?: string;
  /** Requested image width in pixels. */
  width?: number;
}

export function PhotoTile({
  photo,
  title,
  meta,
  count,
  label,
  corner,
  selected,
  pressed,
  dimmed,
  onOpen,
  openLabel,
  width = 320,
}: PhotoTileProps) {
  const body = (
    <>
      {photo && (
        <img
          src={cldUrl(photo, { width, height: Math.round((width * 4) / 3), crop: "fill" })}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {label && (
        <span className="absolute left-1.5 top-1.5 px-2 rounded-full bg-aurum-lime text-aurum-on-tile font-body text-[13px] font-extrabold leading-6">
          {label}
        </span>
      )}
      {count !== undefined && count !== null && count !== false && (
        <span className="absolute right-1.5 top-1.5 min-w-6 px-2 rounded-full bg-aurum-lime text-aurum-on-tile text-center font-body text-[13px] font-extrabold leading-6 tabular-nums">
          {count}
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 px-2.5 pt-7 pb-2 bg-gradient-to-t from-black/75 to-transparent text-left text-white">
        <span className="block font-body text-[15px] font-extrabold leading-tight tabular-nums break-words">
          {title}
        </span>
        {meta && (
          <span className="block font-body text-[13px] font-semibold leading-tight">{meta}</span>
        )}
      </span>
    </>
  );
  const box = [
    "relative block w-full aspect-[3/4] overflow-hidden rounded-[18px] bg-aurum-surface-raised",
    selected && "ring-[3px] ring-aurum-accent ring-offset-2 ring-offset-aurum-bg",
    dimmed && "opacity-55",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="relative min-w-0">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={openLabel}
          aria-pressed={pressed}
          className={box}
        >
          {body}
        </button>
      ) : (
        <div className={box}>{body}</div>
      )}
      {corner && <div className="absolute right-0.5 top-0.5">{corner}</div>}
    </div>
  );
}

export function PhotoGrid({
  columns = 3,
  children,
  className,
}: {
  columns?: 2 | 3;
  children: ReactNode;
  className?: string;
}) {
  const cols =
    columns === 2
      ? "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
      : "grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(130px,1fr))]";
  return (
    <div className={[`grid gap-2 ${cols}`, className].filter(Boolean).join(" ")}>{children}</div>
  );
}

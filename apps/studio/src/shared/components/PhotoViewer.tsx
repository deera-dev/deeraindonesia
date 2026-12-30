import { Modal } from "@deera/shared/components/aurum";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";
import { ViewerPhotoFrame } from "./ViewerPhotoFrame";

export interface ViewerPhoto {
  id: string;
  label: string;
  url: string | null;
  thumb?: string | null;
  /** The uploaded product photo, to compare the result with. */
  source?: string | null;
  /** Shown in place of the photo, e.g. why it failed. */
  message?: string;
}

const SWIPE_PX = 50;
const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

export function PhotoViewer({
  photos,
  id,
  caption,
  extra,
  footer,
  children,
  dock = false,
  onMove,
  onClose,
}: {
  photos: ViewerPhoto[];
  /** Photo on show. The viewer is closed when it is not in the list. */
  id: string | null;
  /** Text under the photo, e.g. what was asked for. */
  caption?: string;
  /** Buttons right under the photo, for what doesn't fit in the footer. */
  extra?: ReactNode;
  footer?: ReactNode;
  /** Panel under the photo. The photo gets smaller and stays in view. */
  children?: ReactNode;
  /** On a laptop the photo stands beside the grid. With a panel open it is centred, so nothing typed gets lost. */
  dock?: boolean;
  onMove: (id: string) => void;
  onClose: () => void;
}) {
  const index = photos.findIndex((p) => p.id === id);
  const photo = photos[index];
  const docked = useWideScreen() && dock && !children;
  const touchX = useRef<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const canMove = !children && !zoomed;
  const prev = canMove ? photos[index - 1] : undefined;
  const next = canMove ? photos[index + 1] : undefined;

  function go(to: ViewerPhoto | undefined) {
    if (to) onMove(to.id);
  }

  const goRef = useRef({ prev, next, go });
  goRef.current = { prev, next, go };
  const open = !!photo;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const nav = goRef.current;
      if (e.key === "ArrowLeft") nav.go(nav.prev);
      if (e.key === "ArrowRight") nav.go(nav.next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <Modal
      open={open}
      size={docked ? "default" : "wide"}
      dock={docked}
      compact
      closeOnBack
      title={photo?.label ?? ""}
      subtitle={photos.length > 1 ? `${index + 1} dari ${photos.length}` : undefined}
      onClose={onClose}
      footer={children ? undefined : footer}
    >
      {photo && (
        <div className={cn("grid grid-cols-1 gap-3", !!children && "sm:grid-cols-2")}>
          <div
            className="relative"
            onTouchStart={(e) => {
              touchX.current = e.touches.length === 1 ? (e.touches[0]?.clientX ?? null) : null;
            }}
            onTouchEnd={(e) => {
              const from = touchX.current;
              const to = e.changedTouches[0]?.clientX;
              touchX.current = null;
              if (from === null || to === undefined || Math.abs(to - from) < SWIPE_PX) return;
              go(to < from ? next : prev);
            }}
          >
            {photo.url ? (
              <ViewerPhotoFrame
                key={photo.id}
                photo={photo}
                small={!!children}
                zoomed={zoomed}
                onZoom={setZoomed}
              />
            ) : (
              <div className="flex h-[46dvh] flex-col items-center justify-center gap-2 rounded-[18px] bg-aurum-surface-raised p-6 text-center text-base text-aurum-text">
                {photo.message ?? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                    Fotonya belum jadi.
                  </>
                )}
              </div>
            )}
            {prev && (
              <NavButton side="left" label="Foto sebelumnya" onClick={() => go(prev)}>
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </NavButton>
            )}
            {next && (
              <NavButton side="right" label="Foto berikutnya" onClick={() => go(next)}>
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </NavButton>
            )}
          </div>
          {children && <div className="min-w-0">{children}</div>}
          {caption && !children && (
            <p className="whitespace-pre-line text-base text-aurum-text">{caption}</p>
          )}
          {!children && extra}
        </div>
      )}
    </Modal>
  );
}

function NavButton({
  side,
  label,
  onClick,
  children,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white",
        side === "left" ? "left-2" : "right-2",
      )}
    >
      {children}
    </button>
  );
}

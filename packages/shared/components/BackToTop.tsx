import type { RefObject } from "react";
import { useScrollVisibility } from "../hooks/useScrollVisibility";

const NAV_CLEAR_OFFSET_PX = 88;
const NO_NAV_OFFSET_PX = 24;

export default function BackToTop({
  threshold = 300,
  scrollEl = null,
  withBottomNav = true,
  offsetPx = null,
  showLabel = true,
  className = "",
}: {
  threshold?: number;
  scrollEl?: RefObject<HTMLElement | null> | null;
  withBottomNav?: boolean;
  offsetPx?: number | null;
  showLabel?: boolean;
  className?: string;
}) {
  const visible = useScrollVisibility({ threshold, scrollEl });

  function scrollToTop() {
    const el = scrollEl?.current ?? null;
    if (el) {
      el.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const resolvedOffset = offsetPx ?? (withBottomNav ? NAV_CLEAR_OFFSET_PX : NO_NAV_OFFSET_PX);

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Kembali ke atas"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      style={{ bottom: `calc(${resolvedOffset}px + env(safe-area-inset-bottom))` }}
      className={`fixed z-40 flex items-center justify-center gap-1.5 h-12 min-w-[48px] px-3 bg-aurum-surface border-2 border-aurum-border shadow-md text-aurum-text-muted transition-all duration-200 ease-out hover:text-aurum-accent hover:border-aurum-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aurum-accent focus-visible:ring-offset-2 active:scale-95 ${
        visible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-2 scale-95 pointer-events-none"
      } ${className || "right-4 [html[data-dock]_&]:right-[calc(var(--aurum-dock-w)+1rem)]"}`}
    >
      <span aria-hidden="true" className="text-base leading-none">
        ↑
      </span>
      {showLabel && (
        <span aria-hidden="true" className="hidden sm:inline font-body text-[11px] leading-none">
          Atas
        </span>
      )}
    </button>
  );
}

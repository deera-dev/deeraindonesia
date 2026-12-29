import { useEffect, useRef, useState } from "react";
import { useSwipe } from "../../../shared/hooks/useSwipe";
import type { Media } from "../utils";

interface PhotoLightboxProps {
  media: Media[];
  index: number | null;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}

export default function PhotoLightbox({ media, index, onClose, onNavigate }: PhotoLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = index !== null && index !== undefined;
  const handlers = useRef({ onClose, onNavigate, index, count: media.length });
  handlers.current = { onClose, onNavigate, index, count: media.length };

  useEffect(() => {
    setZoomed(false);
  }, [index]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      const { onClose: close, onNavigate: navigate, index: i, count } = handlers.current;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowLeft" && i !== null && i > 0) {
        e.preventDefault();
        navigate(-1);
      } else if (e.key === "ArrowRight" && i !== null && i < count - 1) {
        e.preventDefault();
        navigate(1);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [isOpen]);

  const swipe = useSwipe((delta) => {
    if (!zoomed && index !== null && media[index + delta]) onNavigate(delta);
  });

  if (index === null || index === undefined) return null;

  const item = media[index]!;
  const hasPrev = index > 0;
  const hasNext = index < media.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Galeri foto"
      className="fixed inset-0 z-[70] bg-aurum-bg flex items-center justify-center overflow-hidden"
      onClick={onClose}
      {...(item.type === "video" ? {} : swipe)}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Tutup galeri"
        className="absolute top-5 right-5 z-10 text-aurum-text/70 hover:text-aurum-text transition text-2xl leading-none w-11 h-11 flex items-center justify-center"
      >
        &#x2715;
      </button>

      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(-1);
          }}
          aria-label="Sebelumnya"
          className="absolute left-2 md:left-5 z-10 text-aurum-text/70 hover:text-aurum-text transition text-3xl leading-none w-11 h-11 flex items-center justify-center"
        >
          &#8249;
        </button>
      )}

      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(1);
          }}
          aria-label="Berikutnya"
          className="absolute right-2 md:right-5 z-10 text-aurum-text/70 hover:text-aurum-text transition text-3xl leading-none w-11 h-11 flex items-center justify-center"
        >
          &#8250;
        </button>
      )}

      {item.type === "video" ? (
        <video
          key={item.src}
          src={item.src}
          poster={item.poster}
          controls
          playsInline
          onClick={(e) => e.stopPropagation()}
          className="max-w-full max-h-full object-contain select-none"
        />
      ) : (
        <img
          src={item.src}
          alt=""
          onClick={(e) => {
            e.stopPropagation();
            setZoomed((z) => !z);
          }}
          className="max-w-full max-h-full object-contain transition-transform duration-300 select-none"
          style={{
            transform: zoomed ? "scale(2.2)" : "scale(1)",
            cursor: zoomed ? "zoom-out" : "zoom-in",
          }}
        />
      )}

      {media.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 font-body text-[11px] tracking-[0.2em] text-aurum-text/50 pointer-events-none">
          {index + 1} / {media.length}
        </div>
      )}
    </div>
  );
}

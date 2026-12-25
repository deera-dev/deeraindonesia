import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { type PointerEvent, useRef, useState } from "react";
import type { ZonaCrop } from "../schema";

interface Point {
  x: number;
  y: number;
}

interface Rect extends Point {
  width: number;
  height: number;
}

const MIN_RECT = 0.03;

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function rectFromPoints(a: Point, b: Point): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const width = Math.abs(a.x - b.x);
  const height = Math.abs(a.y - b.y);
  return { x, y, width, height };
}

export default function ZonaCropModal({
  zonaLabel,
  photos,
  initialUrl,
  initialCrop,
  onConfirm,
  onCancel,
}: {
  zonaLabel: string;
  photos: string[];
  initialUrl?: string | null;
  initialCrop?: Rect | null;
  onConfirm: (crop: ZonaCrop) => void;
  onCancel: () => void;
}) {
  useBackButtonClose(true, onCancel);
  const [url, setUrl] = useState<string | null>(
    initialUrl ?? (photos.length === 1 ? (photos[0] ?? null) : null),
  );
  const [rect, setRect] = useState<Rect | null>(initialCrop ?? null);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  function pointFromEvent(e: PointerEvent<HTMLElement>): Point {
    const box = imgRef.current!.getBoundingClientRect();
    return {
      x: clamp01((e.clientX - box.left) / box.width),
      y: clamp01((e.clientY - box.top) / box.height),
    };
  }

  function handlePointerDown(e: PointerEvent<HTMLElement>) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = pointFromEvent(e);
    setDragStart(p);
    setRect(null);
  }

  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    if (!dragStart) return;
    const p = pointFromEvent(e);
    setRect(rectFromPoints(dragStart, p));
  }

  function handlePointerUp() {
    setDragStart(null);
    setRect((r) => (r && r.width >= MIN_RECT && r.height >= MIN_RECT ? r : null));
  }

  function handleConfirm() {
    if (!url || !rect) return;
    onConfirm({ url, x: rect.x, y: rect.y, width: rect.width, height: rect.height });
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onCancel} />
      <div className="relative bg-aurum-surface w-full max-w-lg mx-auto border-t-2 md:border-2 border-aurum-border shadow-2xl flex flex-col h-[100dvh] md:h-auto md:max-h-[90dvh]">
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b-2 border-aurum-border">
          <h3 className="text-aurum-accent text-lg font-display leading-none">
            Potongan Foto — {zonaLabel}
          </h3>
          <button
            aria-label="Tutup"
            onClick={onCancel}
            className="text-aurum-text-muted hover:text-aurum-danger transition text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-4">
          {!url ? (
            <>
              <p className="text-xs text-aurum-text-muted mb-2">Pilih foto untuk dipotong:</p>
              <div className="flex flex-wrap gap-2" data-testid="zona-crop-foto-picker">
                {photos.map((p, i) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setUrl(p)}
                    className="w-16 h-20 border-2 border-aurum-border hover:border-aurum-accent overflow-hidden"
                  >
                    <img
                      src={cldUrl(p, { width: 128, height: 160, crop: "fill" })}
                      alt={`foto ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-aurum-text-muted mb-2">
                Tahan &amp; geser di atas foto untuk menandai bagian {zonaLabel.toLowerCase()}.
              </p>
              <div
                ref={imgRef}
                className="relative select-none touch-none"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                data-testid="zona-crop-stage"
              >
                <img
                  src={cldUrl(url, { width: 700 })}
                  alt={zonaLabel}
                  className="w-full h-auto block pointer-events-none"
                  draggable={false}
                />
                {rect && (
                  <div
                    data-testid="zona-crop-rect"
                    className="absolute border-2 border-aurum-accent bg-aurum-accent/25"
                    style={{
                      left: `${rect.x * 100}%`,
                      top: `${rect.y * 100}%`,
                      width: `${rect.width * 100}%`,
                      height: `${rect.height * 100}%`,
                    }}
                  />
                )}
              </div>
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setUrl(null);
                    setRect(null);
                  }}
                  className="mt-2 text-xs text-aurum-accent underline"
                >
                  Ganti foto
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border p-3 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 text-sm font-semibold text-aurum-text-muted border border-aurum-border hover:text-aurum-text transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!url || !rect}
            className="flex-1 py-3 text-sm font-semibold bg-aurum-accent text-aurum-on-accent hover:bg-aurum-accent-hover transition disabled:opacity-40"
          >
            Pakai Potongan Ini
          </button>
        </div>
      </div>
    </div>
  );
}

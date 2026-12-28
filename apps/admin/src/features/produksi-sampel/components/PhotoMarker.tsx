import { cldUrl } from "@deera/shared/lib/cloudinary";
import { type MouseEvent, useRef, useState } from "react";
import type { ZonaCatatan, ZonaCrop } from "../schema";
import { cropAround, markedZones, WO_ZONA } from "../utils";

interface Spot {
  x: number;
  y: number;
}

export default function PhotoMarker({
  photos,
  zona,
  selected,
  onMark,
  onSelect,
}: {
  photos: string[];
  zona: ZonaCatatan;
  selected: string | null;
  onMark: (key: string, crop: ZonaCrop) => void;
  onSelect: (key: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const url = photos[Math.min(index, photos.length - 1)];
  const marked = markedZones(zona);

  if (!url) return null;

  function handleTap(e: MouseEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    if (e.detail === 0 || !box.width || !box.height) {
      setSpot({ x: 0.5, y: 0.35 });
      return;
    }
    setSpot({
      x: (e.clientX - box.left) / box.width,
      y: (e.clientY - box.top) / box.height,
    });
  }

  function choose(key: string) {
    if (!spot || !url) return;
    const img = imgRef.current;
    const aspect = img?.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.75;
    onMark(key, cropAround(url, spot.x, spot.y, aspect));
    setSpot(null);
  }

  return (
    <div>
      <div className="relative w-fit max-w-full mx-auto rounded-[22px] overflow-hidden bg-aurum-surface-raised">
        <button
          type="button"
          onClick={handleTap}
          aria-label="Ketuk bagian baju di foto"
          className="block rounded-none cursor-crosshair"
        >
          <img
            ref={imgRef}
            src={cldUrl(url, { width: 900 })}
            alt="Foto acuan"
            draggable={false}
            className="block w-auto max-w-full max-h-[52dvh] lg:max-h-[68dvh]"
          />
        </button>
        {WO_ZONA.filter((z) => marked.includes(z.key) && zona[z.key]?.crop?.url === url).map(
          (z) => {
            const crop = zona[z.key]!.crop!;
            return (
              <button
                key={z.key}
                type="button"
                onClick={() => onSelect(z.key)}
                aria-label={`Buka catatan ${z.label}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center"
                style={{
                  left: `${(crop.x + crop.width / 2) * 100}%`,
                  top: `${(crop.y + crop.height / 2) * 100}%`,
                }}
              >
                <span
                  className={`px-3 py-1 rounded-full font-body text-sm font-bold shadow-md ${
                    selected === z.key
                      ? "bg-aurum-lime text-aurum-on-tile"
                      : "bg-black/80 text-white"
                  }`}
                >
                  {z.label}
                </span>
              </button>
            );
          },
        )}
        {spot && (
          <>
            <span
              aria-hidden="true"
              className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-aurum-lime border-4 border-black/80 pointer-events-none"
              style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
            />
            <div
              role="group"
              aria-label="Bagian apa ini?"
              className={`absolute inset-x-2 p-3 rounded-2xl bg-aurum-surface shadow-lg ${
                spot.y > 0.55 ? "top-2" : "bottom-2"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-body text-sm font-bold text-aurum-text">Bagian apa ini?</p>
                <button
                  type="button"
                  aria-label="Batal menandai"
                  onClick={() => setSpot(null)}
                  className="w-11 h-11 -m-2 text-xl leading-none text-aurum-text-muted"
                >
                  ×
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WO_ZONA.map((z) => (
                  <button
                    key={z.key}
                    type="button"
                    onClick={() => choose(z.key)}
                    className="min-h-11 px-3.5 rounded-full bg-aurum-surface-raised font-body text-sm font-bold text-aurum-text hover:bg-aurum-lime hover:text-aurum-on-tile"
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto" role="group" aria-label="Pilih foto">
          {photos.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-label={`Foto ${i + 1}`}
              aria-pressed={p === url}
              onClick={() => {
                setIndex(i);
                setSpot(null);
              }}
              className={`shrink-0 w-12 h-16 rounded-xl overflow-hidden border-2 ${
                p === url ? "border-aurum-accent" : "border-transparent opacity-70"
              }`}
            >
              <img
                src={cldUrl(p, { width: 96, height: 128, crop: "fill" })}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

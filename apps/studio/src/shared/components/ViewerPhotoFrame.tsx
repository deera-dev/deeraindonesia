import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useEffect, useState } from "react";
import { cn } from "../lib/utils";
import type { ViewerPhoto } from "./PhotoViewer";

export function ViewerPhotoFrame({
  photo,
  small,
  zoomed,
  onZoom,
}: {
  photo: ViewerPhoto;
  small: boolean;
  zoomed: boolean;
  onZoom: (zoomed: boolean) => void;
}) {
  const [showSource, setShowSource] = useState(false);
  const shown = (showSource ? photo.source : photo.url) ?? "";
  const corner = showSource ? (photo.thumb ?? photo.url) : photo.source;

  useEffect(() => () => onZoom(false), [onZoom]);

  return (
    <div className="relative overflow-hidden rounded-[18px] bg-aurum-surface-raised">
      <div
        className={cn(
          "overflow-auto",
          small
            ? "h-[34dvh] sm:h-[58dvh]"
            : "h-[62dvh] [.aurum-modal-overlay--dock_&]:h-[min(72dvh,620px)]",
        )}
      >
        <button
          type="button"
          onClick={() => onZoom(!zoomed)}
          aria-label={zoomed ? "Kecilkan foto" : "Perbesar foto"}
          className={cn(
            "block",
            zoomed ? "w-[220%] cursor-zoom-out" : "h-full w-full cursor-zoom-in",
          )}
        >
          <img
            src={cldUrl(shown, { width: 1600 })}
            alt={showSource ? `Foto asli ${photo.label}` : photo.label}
            style={
              photo.thumb && !showSource && !zoomed
                ? {
                    background: `url(${JSON.stringify(photo.thumb)}) center / contain no-repeat`,
                  }
                : undefined
            }
            className={zoomed ? "w-full" : "h-full w-full object-contain"}
          />
        </button>
      </div>
      {photo.source && corner && !zoomed && (
        <button
          type="button"
          onClick={() => setShowSource((v) => !v)}
          className="absolute bottom-2 left-2 flex flex-col overflow-hidden rounded-xl bg-black/70 text-center text-[13px] font-bold text-white ring-2 ring-white/70"
        >
          <img src={cldUrl(corner, { width: 160 })} alt="" className="h-[72px] w-14 object-cover" />
          <span className="px-1 py-0.5">{showSource ? "Hasil" : "Asli"}</span>
        </button>
      )}
    </div>
  );
}

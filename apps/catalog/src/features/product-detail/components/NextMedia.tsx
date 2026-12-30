import { Play } from "lucide-react";
import type { Media } from "../utils";
import HeroImage from "./HeroImage";

/** The photo after the open one, beside it on a laptop. A video waits as its poster until picked. */
export default function NextMedia({
  media,
  className,
  onZoom,
  onSelect,
}: {
  media: Media;
  className: string;
  onZoom: () => void;
  onSelect: () => void;
}) {
  return (
    <div className={className}>
      {media.type === "video" ? (
        <button
          type="button"
          onClick={onSelect}
          aria-label="Putar video produk"
          className="relative block w-full"
        >
          <img
            src={media.poster}
            alt=""
            className="block w-full max-h-[calc(100dvh-7.5rem)] object-contain"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Play className="w-12 h-12 text-white" fill="currentColor" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <HeroImage src={media.src} blurSrc={media.blurSrc} alt={media.alt} onClick={onZoom} />
      )}
    </div>
  );
}

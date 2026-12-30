import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Play } from "lucide-react";
import type { Media } from "../utils";

interface MediaThumbsProps {
  media: Media[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export default function MediaThumbs({ media, activeIndex, onSelect }: MediaThumbsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto px-4 py-2 lg:flex-wrap lg:justify-center lg:py-4 bg-aurum-bg lg:bg-transparent">
      {media.map((m, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i)}
          aria-label={m.type === "video" ? "Lihat video produk" : `Lihat foto ${i + 1}`}
          aria-current={i === activeIndex}
          className={
            "relative shrink-0 w-11 h-14 lg:w-16 lg:h-20 overflow-hidden rounded-xl border-2 transition " +
            (i === activeIndex
              ? "border-aurum-accent"
              : "border-transparent opacity-65 hover:opacity-100")
          }
        >
          <img
            src={m.type === "video" ? m.poster : cldUrl(m.src, { width: 150 })}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover"
          />
          {m.type === "video" && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/30">
              <Play className="w-4 h-4 text-white" fill="currentColor" aria-hidden="true" />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Play } from "lucide-react";
import type { ReactNode } from "react";
import { useSwipe } from "../../../shared/hooks/useSwipe";
import type { Media } from "../utils";
import HeroImage from "./HeroImage";
import MediaThumbs from "./MediaThumbs";
import NextMedia from "./NextMedia";

interface ProductGalleryProps {
  media: Media[];
  photoCount: number;
  seriWarnaIndex: number;
  activeIndex: number;
  onSelect: (index: number) => void;
  onZoom: (index: number) => void;
  ambientPhoto: string | null;
  badges: ReactNode;
  star: ReactNode;
}

const pillCls =
  "inline-flex items-center gap-1 px-2.5 rounded-full bg-black/65 text-white font-body text-[13px] font-bold leading-7 tabular-nums";

/** Laptop: as wide as a 3:4 photo that fits the screen height together with the thumbnails. */
const frameCls =
  "lg:flex-1 lg:min-w-0 lg:max-w-[calc((100dvh-7.5rem)*0.75)] lg:rounded-[22px] lg:overflow-hidden";

export default function ProductGallery({
  media,
  photoCount,
  seriWarnaIndex,
  activeIndex,
  onSelect,
  onZoom,
  ambientPhoto,
  badges,
  star,
}: ProductGalleryProps) {
  const swipe = useSwipe((delta) => {
    if (media[activeIndex + delta]) onSelect(activeIndex + delta);
  });
  const active = media[activeIndex] ?? media[0];
  const wide = useWideScreen(TABLE_WIDTH);
  const nextIndex = (activeIndex + 1) % Math.max(media.length, 1);
  const next = media.length > 1 ? media[nextIndex] : undefined;
  const hasVideo = media.some((m) => m.type === "video");
  const overlayY = active?.type === "video" ? "bottom-16" : "bottom-3";

  return (
    <div className="relative min-w-0">
      {ambientPhoto && (
        <div className="hidden lg:block fixed inset-0 z-0 pointer-events-none overflow-hidden lg:left-[380px] xl:left-[440px]">
          <img
            src={cldUrl(ambientPhoto, { width: 300 })}
            alt=""
            aria-hidden
            loading="lazy"
            className="w-full h-full object-cover blur-md opacity-30"
          />
          <div className="absolute inset-0 bg-black/70" />
        </div>
      )}

      <div className="relative z-10">
        <div className="contents lg:flex lg:items-start lg:justify-center lg:gap-3 lg:px-6 lg:pt-6">
          <div className={`relative ${frameCls}`}>
            <div className="w-full aspect-[3/4] max-h-[61svh] overflow-hidden sm:max-lg:w-auto sm:max-lg:h-[61svh] sm:max-lg:mx-auto lg:aspect-auto lg:max-h-none">
              {!active ? (
                <div className="flex items-center justify-center w-full h-full bg-aurum-surface lg:h-[calc(100dvh-7.5rem)]">
                  <p className="font-body text-aurum-text-muted text-base">Foto belum tersedia</p>
                </div>
              ) : active.type === "video" ? (
                <video
                  key={active.src}
                  src={active.src}
                  poster={active.poster}
                  controls
                  autoPlay={false}
                  playsInline
                  className="w-full h-full object-cover block bg-aurum-bg lg:h-auto lg:!max-h-[calc(100dvh-7.5rem)] lg:object-contain"
                  style={{ maxHeight: "90vh" }}
                />
              ) : (
                <div className="w-full h-full [touch-action:pan-y_pinch-zoom] lg:h-auto" {...swipe}>
                  <HeroImage
                    key={active.src}
                    src={active.src}
                    blurSrc={active.blurSrc}
                    alt={active.alt}
                    priority={activeIndex === 0}
                    onClick={() => onZoom(activeIndex)}
                    fit={activeIndex === seriWarnaIndex ? "contain" : "cover"}
                  />
                </div>
              )}
            </div>

            <Link
              to="/catalog"
              aria-label="Kembali ke katalog"
              className="absolute left-3 top-3 w-11 h-11 flex items-center justify-center rounded-full bg-black/65 text-white lg:hidden"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </Link>
            <div className="absolute right-3 top-3 z-10">{star}</div>

            <div
              className={`absolute left-3 ${overlayY} right-20 flex flex-wrap gap-1.5 pointer-events-none lg:bottom-auto lg:top-4`}
            >
              {badges}
              {hasVideo && (
                <span className={pillCls}>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Video
                </span>
              )}
              {photoCount > 1 && (
                <span className={`${pillCls} max-lg:hidden`}>{photoCount} Foto</span>
              )}
            </div>

            {media.length > 1 && (
              <div
                className={`absolute right-3 ${overlayY} pointer-events-none lg:bottom-auto lg:top-5 lg:right-16 ${pillCls}`}
              >
                {activeIndex + 1} / {media.length}
              </div>
            )}
          </div>
          {wide && next && (
            <NextMedia
              key={next.src}
              media={next}
              className={`relative ${frameCls}`}
              onZoom={() => onZoom(nextIndex)}
              onSelect={() => onSelect(nextIndex)}
            />
          )}
        </div>

        {media.length > 1 && (
          <MediaThumbs media={media} activeIndex={activeIndex} onSelect={onSelect} />
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";

interface HeroImageProps {
  src: string;
  blurSrc: string;
  alt: string;
  priority?: boolean;
  onClick?: () => void;
  fit?: "cover" | "contain";
}

export default function HeroImage({
  src,
  blurSrc,
  alt,
  priority,
  onClick,
  fit = "cover",
}: HeroImageProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    if (!src || typeof window === "undefined") return;
    const img = new window.Image();
    img.onload = () => setReady(true);
    /* v8 ignore next @preserve -- fallback defensif kalau Image gagal load
       (mis. network error); tanpa ini foto akan macet di versi blur
       selamanya. Jarang terjadi & sulit dipicu deterministik di test. */
    img.onerror = () => setReady(true);
    img.src = src;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);

  return (
    <img
      src={ready ? src : blurSrc}
      alt={alt}
      loading="eager"
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onClick={onClick}
      className={
        "w-full h-full block cursor-zoom-in transition-[filter] duration-500 ease-out lg:h-auto lg:max-h-[calc(100dvh-7.5rem)] lg:[object-fit:contain] " +
        (fit === "contain" ? "object-contain bg-aurum-bg " : "object-cover object-[50%_25%] ") +
        (ready ? "blur-0" : "blur-md scale-[1.02]")
      }
    />
  );
}

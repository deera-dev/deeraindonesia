import { Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface FavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  size?: "md" | "lg";
  /** Names the product for screen readers when many stars share a page. */
  kode?: string;
  /** Dark circle behind the star, so it stays readable on a photo. */
  onPhoto?: boolean;
  className?: string;
}

function starColor(active: boolean, onPhoto: boolean) {
  if (onPhoto) return active ? "bg-aurum-lime text-aurum-on-tile" : "bg-black/65 text-white";
  return active ? "text-aurum-accent" : "text-aurum-text/50";
}

export default function FavoriteButton({
  active,
  onToggle,
  size = "md",
  kode,
  onPhoto = false,
  className = "",
}: FavoriteButtonProps) {
  const [pop, setPop] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!active) return;
    setPop(true);
    const t = setTimeout(() => setPop(false), 400);
    return () => clearTimeout(t);
  }, [active]);

  const large = size === "lg" || onPhoto;
  const label = active
    ? `Hapus ${kode ? `${kode} ` : ""}dari favorit`
    : `Tambah ${kode ? `${kode} ` : ""}ke favorit`;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-label={label}
      aria-pressed={active}
      className={
        "flex items-center justify-center transition active:scale-90 " +
        (large ? "w-11 h-11 text-2xl" : "w-9 h-9 text-lg") +
        " " +
        className
      }
    >
      <span
        className={
          (onPhoto
            ? "w-[34px] h-[34px] rounded-full flex items-center justify-center "
            : "inline-block ") +
          starColor(active, onPhoto) +
          (pop ? " animate-favorite-pop" : "")
        }
      >
        <Star
          className={onPhoto ? "w-[18px] h-[18px]" : large ? "w-6 h-6" : "w-5 h-5"}
          fill={active ? "currentColor" : "none"}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}

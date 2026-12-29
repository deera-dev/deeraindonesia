import { Flame } from "lucide-react";
import { TERLARIS_LABELS } from "../../product-catalog/utils";

interface StatusBadgesProps {
  terlarisPeriode: string | null;
  baru: boolean;
  soldOut: boolean;
  limited: boolean;
}

const badgeCls =
  "animate-chip-in inline-flex items-center gap-1 px-2.5 rounded-full font-body text-[13px] font-extrabold leading-7";

export default function StatusBadges({
  terlarisPeriode,
  baru,
  soldOut,
  limited,
}: StatusBadgesProps) {
  const terlarisLabel = terlarisPeriode ? TERLARIS_LABELS[terlarisPeriode] : null;
  return (
    <>
      {soldOut && <span className={`${badgeCls} bg-aurum-danger text-aurum-on-tile`}>Habis</span>}
      {terlarisLabel && (
        <span className={`${badgeCls} bg-aurum-warning text-aurum-on-tile`}>
          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
          {terlarisLabel}
        </span>
      )}
      {baru && <span className={`${badgeCls} bg-aurum-lime text-aurum-on-tile`}>Baru</span>}
      {!soldOut && limited && (
        <span className={`${badgeCls} bg-aurum-danger text-aurum-on-tile`}>Stok Terbatas</span>
      )}
    </>
  );
}

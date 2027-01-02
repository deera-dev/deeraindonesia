import { linkCls } from "../../../shared/lib/format";

interface BelumMasukProps {
  names: string[];
  onOpen?: () => void;
}

/** Sewers whose cards are not in this week yet, shown before it is locked. */
export default function BelumMasuk({ names, onOpen }: BelumMasukProps) {
  if (names.length === 0) return null;
  return (
    <div className="rounded-[22px] bg-aurum-peach px-4 py-3 font-body text-sm text-aurum-on-tile">
      <p className="font-bold">
        {names.length} penjahit punya kartu yang belum masuk gajian: {names.join(", ")}
      </p>
      {onOpen && (
        <button
          type="button"
          onClick={onOpen}
          className={`${linkCls} !text-aurum-on-tile min-h-11`}
        >
          Buka Tim Jahit
        </button>
      )}
    </div>
  );
}

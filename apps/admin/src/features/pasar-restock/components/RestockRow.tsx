import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { RestockCard } from "../schema";
import {
  chosenPicks,
  isProdukBaru,
  pickLines,
  type RestockSelection,
  restockAlerts,
  restockPicks,
  sumPicks,
} from "../utils";

export default function RestockRow({
  card,
  image,
  selected,
  onToggle,
  onColors,
}: {
  card: RestockCard;
  image: string | null | undefined;
  selected: RestockSelection;
  onToggle: () => void;
  onColors: () => void;
}) {
  const all = restockPicks(card);
  const chosen = chosenPicks(card, selected);
  const isIn = chosen.length > 0;
  const shown = isIn ? chosen : all;
  const lines = pickLines(shown);
  const { short, almostGone, pendingQty } = restockAlerts(card);
  const canBring = all.length > 0;

  return (
    <PhotoRow
      photo={image ?? null}
      badge={canBring && (isIn ? "✓" : "+")}
      title={card.kode}
      note={isProdukBaru(card.tanggal) ? "Baru" : undefined}
      selected={isIn}
      pressed={canBring ? isIn : undefined}
      dimmed={!canBring}
      onOpen={canBring ? onToggle : undefined}
      openLabel={`Bawa ${card.kode}, ${sumPicks(shown)} pcs`}
      action={
        <button
          type="button"
          onClick={onColors}
          aria-label={`${canBring ? "Ubah" : "Lihat"} warna ${card.kode}`}
          className="w-14 lg:w-auto lg:whitespace-nowrap min-h-11 font-body text-sm font-bold leading-tight text-aurum-text underline underline-offset-4"
        >
          {canBring ? "Ubah warna" : "Lihat warna"}
        </button>
      }
    >
      {canBring ? (
        <RowMeta tone="strong">Bawa {sumPicks(shown)} pcs</RowMeta>
      ) : (
        <RowMeta tone="warning">Gudang kosong, nggak bisa dibawa dari sini</RowMeta>
      )}
      {lines.map((l) => (
        <RowMeta key={l.size}>
          {l.size}: {l.text}
        </RowMeta>
      ))}
      {short.length > 0 && <RowMeta tone="warning">Gudang kurang: {short.join(", ")}</RowMeta>}
      {almostGone.length > 0 && (
        <RowMeta tone="danger">Stok hampir habis: {almostGone.join(", ")}</RowMeta>
      )}
      {pendingQty > 0 && (
        <RowMeta tone="warning">{pendingQty} pcs sudah ada di transfer lain</RowMeta>
      )}
    </PhotoRow>
  );
}

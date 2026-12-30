import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import type { KodeLines } from "../../transfer/selection";
import { shortColors, sizeText } from "../hooks";
import type { PackCandidate, PackSize } from "../schema";

export default function PackRow({
  item,
  line,
  photo,
  size,
  isIn,
  onToggle,
  onColors,
}: {
  item: PackCandidate;
  line: KodeLines | undefined;
  photo: string | null | undefined;
  size: PackSize;
  isIn: boolean;
  onToggle: () => void;
  onColors: () => void;
}) {
  const sizes = line?.sizes ?? [];
  const pcs = isIn
    ? sizes.reduce((s, l) => s + l.pcs, 0)
    : Object.values(item.pack).reduce((s, n) => s + n, 0);
  const short = shortColors(item.rows, size);
  const gone = sizes
    .filter((l) => l.colors.length > 0 && l.colors.length < item.colorCount)
    .map(
      (l) =>
        `${sizes.length > 1 ? `${l.size} ` : ""}${l.colors.length} dari ${item.colorCount} warna`,
    );

  return (
    <PhotoRow
      photo={photo ?? null}
      badge={isIn ? "✓" : "+"}
      title={item.kode}
      selected={isIn}
      pressed={isIn}
      onOpen={onToggle}
      openLabel={`Bawa ${item.kode}, ${pcs} pcs`}
      action={
        <button
          type="button"
          onClick={onColors}
          aria-label={`Ubah warna ${item.kode}`}
          className="w-14 lg:w-auto lg:whitespace-nowrap min-h-11 font-body text-sm font-bold leading-tight text-aurum-text underline underline-offset-4"
        >
          Ubah warna
        </button>
      }
    >
      <RowMeta>{item.why}</RowMeta>
      <RowMeta tone="strong">
        {isIn ? "Bawa" : "Bisa bawa"} {pcs} pcs
      </RowMeta>
      {isIn &&
        sizes
          .filter((l) => l.pcs > 0)
          .map((l) => (
            <RowMeta key={l.size}>
              {l.size}: {sizeText(l, size)}
            </RowMeta>
          ))}
      {gone.length > 0 && <RowMeta tone="warning">Tinggal {gone.join(", ")}</RowMeta>}
      {short.length > 0 && <RowMeta tone="warning">{short.join(", ")}</RowMeta>}
      {item.notes.map((n) => (
        <RowMeta key={n} tone="warning">
          {n}
        </RowMeta>
      ))}
    </PhotoRow>
  );
}

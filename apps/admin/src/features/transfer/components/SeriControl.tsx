import type { SizeLine } from "../selection";

const round =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised font-body text-xl font-extrabold leading-none text-aurum-text disabled:opacity-30";

/** Repeatable amount: "+ 1 seri" turns into minus, the count written out, plus. */
export default function SeriControl({
  line,
  onAddSeri,
  onRemoveSeri,
  onUncolored,
  onColors,
}: {
  line: SizeLine;
  onAddSeri: () => void;
  onRemoveSeri: () => void;
  onUncolored: (qty: number) => void;
  /** Left out inside the color sheet, where the colors are already open. */
  onColors?: () => void;
}) {
  const name = `${line.kode} ${line.size}`;
  const colored = line.colors.length > 0;
  const { pcs, seri, lebih, seriLeft } = line;
  const canAdd = line.canAdd && (!colored || seriLeft > 0 || !!onColors);
  const canRemove = !colored || seri > 0 || !!onColors;
  const add = () => {
    if (!colored) onUncolored(pcs + 1);
    else if (seriLeft > 0) onAddSeri();
    else onColors?.();
  };
  const remove = () => {
    if (!colored) onUncolored(pcs - 1);
    else if (seri > 0) onRemoveSeri();
    else onColors?.();
  };

  if (pcs === 0) {
    return (
      <button
        type="button"
        onClick={add}
        disabled={!canAdd}
        aria-label={`Tambah 1 ${colored ? "seri" : "pcs"} ${name}`}
        className="shrink-0 min-h-11 px-3.5 rounded-full border border-aurum-border-strong font-body text-[15px] font-bold whitespace-nowrap text-aurum-text hover:border-aurum-accent disabled:opacity-40"
      >
        {colored ? "+ 1 seri" : "+ 1"}
      </button>
    );
  }

  const main = colored && seri > 0 ? `${seri} seri` : `${pcs} pcs`;
  const extra = colored && seri > 0 ? (lebih > 0 ? `+ ${lebih} pcs` : `${pcs} pcs`) : null;
  return (
    <div role="group" aria-label={`Dipilih ${name}`} className="shrink-0 flex items-center">
      <button
        type="button"
        onClick={remove}
        disabled={!canRemove}
        aria-label={
          !colored
            ? `Kurangi 1 pcs ${name}`
            : seri > 0
              ? `Kurangi 1 seri ${name}`
              : `Kurangi lewat warna ${name}`
        }
        className={round}
      >
        −
      </button>
      <span
        role="status"
        className="min-w-[60px] px-1 text-center font-body text-[15px] font-extrabold leading-tight tabular-nums text-aurum-text"
      >
        {main}
        {extra && (
          <span className="block text-[13px] font-semibold text-aurum-text-muted">{extra}</span>
        )}
      </span>
      <button
        type="button"
        onClick={add}
        disabled={!canAdd}
        aria-label={
          !colored
            ? `Tambah 1 pcs ${name}`
            : seriLeft > 0
              ? `Tambah 1 seri ${name}`
              : `Pilih warna yang masih ada ${name}`
        }
        className={round}
      >
        +
      </button>
    </div>
  );
}

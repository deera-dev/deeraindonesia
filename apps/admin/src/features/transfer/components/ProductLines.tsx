import { Button, PhotoThumb, RowMeta } from "@deera/shared/components/aurum";
import type { KodeLines, SizeLine } from "../selection";
import type { TransferFormState } from "../useTransferForm";
import SeriControl from "./SeriControl";

function seriNote({ colors, seriMax }: SizeLine, colorTotal: number): string {
  if (colors.length === 0) return "belum ada warna";
  const missing = colors.length < colorTotal ? `${colors.length} dari ${colorTotal} warna, ` : "";
  return `${missing}cukup ${seriMax} seri`;
}

export default function ProductLines({
  item,
  photo,
  colorTotal,
  form,
  onColors,
}: {
  item: KodeLines;
  photo: string | null | undefined;
  colorTotal: number;
  form: Pick<TransferFormState, "addSeri" | "removeSeri" | "setQty">;
  onColors: () => void;
}) {
  const { kode, sizes } = item;
  const pcs = sizes.reduce((s, l) => s + l.pcs, 0);
  return (
    <article
      className={`flex items-start gap-3 p-2.5 rounded-[22px] bg-aurum-surface ${pcs > 0 ? "ring-2 ring-aurum-accent" : ""}`}
    >
      <button type="button" onClick={onColors} aria-label={`Buka ${kode}`} className="shrink-0">
        <PhotoThumb photo={photo} badge={pcs || null} />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-h-11">
          <h3 className="flex-1 min-w-0 font-body text-base font-extrabold leading-snug tabular-nums text-aurum-text break-words">
            {kode}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 !bg-aurum-surface-raised"
            onClick={onColors}
            aria-label={`Ubah warna ${kode}`}
          >
            Ubah warna
          </Button>
        </div>
        {sizes.map((line) => (
          <div key={line.size} className="flex items-center gap-2 min-h-11 mt-1">
            <div className="flex-1 min-w-0">
              <RowMeta>
                <strong className="font-extrabold text-aurum-text">{line.size}</strong> {line.stok}{" "}
                pcs
              </RowMeta>
              <RowMeta tone={line.colors.length < colorTotal ? "warning" : "muted"}>
                {seriNote(line, colorTotal)}
              </RowMeta>
            </div>
            <SeriControl
              line={line}
              onAddSeri={() => form.addSeri(line)}
              onRemoveSeri={() => form.removeSeri(line)}
              onUncolored={(qty) =>
                line.uncolored &&
                form.setQty(line.uncolored.key, qty, Math.max(line.uncolored.available, 0))
              }
              onColors={onColors}
            />
          </div>
        ))}
      </div>
    </article>
  );
}

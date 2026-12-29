import type { HppConfigRow } from "../schema";
import { fmtRp } from "../utils";

function fmtTanggal(iso: string | null | undefined) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

export default function ConfigRow({
  row,
  onOpenEdit,
}: {
  row: HppConfigRow;
  onOpenEdit: (row: HppConfigRow) => void;
}) {
  const tanggal = fmtTanggal(row.updated_at);

  return (
    <button
      type="button"
      onClick={() => onOpenEdit(row)}
      className="w-full flex items-center justify-between gap-3 px-3 py-3 text-left hover:bg-aurum-surface-raised transition"
    >
      <div className="min-w-0">
        <p className="text-sm text-aurum-text">{row.label}</p>
        {row.keterangan && (
          <p className="text-xs text-aurum-text-muted truncate">{row.keterangan}</p>
        )}
        {tanggal && (
          <p className="text-[10px] text-aurum-text-muted/70 mt-0.5">
            Diubah {tanggal}
            {row.updated_by ? ` · ${row.updated_by}` : ""}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-sm font-semibold text-aurum-accent">{fmtRp(row.nilai)}</span>
        <span className="text-aurum-text-muted/70">›</span>
      </div>
    </button>
  );
}

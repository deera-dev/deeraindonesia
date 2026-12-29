import { NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import BottomSheet from "../../../shared/components/BottomSheet";
import type { HppConfigRow } from "../schema";
import { fieldFullCls } from "../utils";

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

export default function ConfigEditSheet({
  row,
  onClose,
  onSave,
  saving,
}: {
  row: HppConfigRow;
  onClose: () => void;
  onSave: (row: HppConfigRow, nilai: number) => void;
  saving: boolean;
}) {
  const [val, setVal] = useState(String(row.nilai ?? 0));
  const tanggal = fmtTanggal(row.updated_at);
  const isDirty = Number(val) !== row.nilai;

  return (
    <BottomSheet
      title={row.label}
      onClose={onClose}
      maxWidthClass="max-w-sm"
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 font-body text-xs border border-aurum-border text-aurum-text transition"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={() => onSave(row, Number(val))}
            className="flex-1 py-3 font-body text-xs text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover disabled:opacity-50 transition"
          >
            {saving ? "..." : "Simpan"}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {row.keterangan && <p className="text-xs text-aurum-text-muted">{row.keterangan}</p>}

        <div>
          <label className="block text-xs font-body text-aurum-text-muted mb-1">Nilai (Rp)</label>
          <NumberField
            kind="money"
            min={0}
            autoFocus
            value={val}
            onChange={setVal}
            className={fieldFullCls + " text-lg"}
          />
        </div>

        <p className="text-xs text-aurum-text-muted flex gap-1.5">
          <span aria-hidden="true">ⓘ</span>
          <span>
            Nilai ini cuma default untuk Template HPP baru. Tidak mengubah Template yang sudah
            tersimpan.
          </span>
        </p>

        {tanggal && (
          <p className="text-xs text-aurum-text-muted/70">
            Diubah terakhir {tanggal}
            {row.updated_by ? ` oleh ${row.updated_by}` : ""}
          </p>
        )}
      </div>
    </BottomSheet>
  );
}

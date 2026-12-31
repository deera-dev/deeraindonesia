import { Button } from "@deera/shared/components/aurum";
import { Check } from "lucide-react";
import type { KodeReconciliation } from "../schema";
import { gudangChange } from "./gudangText";

function pcsOf(state: KodeReconciliation): number {
  return state.rows.reduce((a, r) => a + (Number(r.qtyKartu) || 0), 0);
}

export function AutoKodeSummary({
  state,
  onEdit,
}: {
  state: KodeReconciliation;
  onEdit: () => void;
}) {
  const tambah = state.rows.reduce((a, r) => a + Math.max(0, Number(r.qtyDitambahkan) || 0), 0);
  const keluar = state.rows.reduce((a, r) => a + Math.max(0, -Number(r.qtyDitambahkan) || 0), 0);
  const dariBatch = state.rows.some((r) => r.fromBatch);
  const jumlah = `${pcsOf(state)} pcs dari finishing ${state.jumlahFinance} pcs`;
  return (
    <div className="border border-aurum-border">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-aurum-surface-raised">
        <p className="font-semibold text-sm text-aurum-text min-w-0 truncate">
          <Check className="inline w-4 h-4 mr-1 -mt-0.5 text-aurum-success" aria-hidden="true" />
          {state.kode}
        </p>
        <Button variant="ghost" size="sm" className="shrink-0" onClick={onEdit}>
          Ubah
        </Button>
      </div>
      <div className="px-3 py-2 space-y-0.5">
        {state.rows.map((r, i) => (
          <div key={i} className="flex justify-between gap-2 text-sm text-aurum-text">
            <span className="min-w-0 truncate">
              {r.size} · {r.warna === "_" ? "(tanpa warna)" : r.warna}
            </span>
            <span className="shrink-0">
              {r.qtyKartu} pcs →{" "}
              <b className="text-aurum-accent">
                {r.fromBatch && r.qtyDitambahkan === 0
                  ? "sudah di stok"
                  : gudangChange(r.qtyDitambahkan, -r.qtyDitambahkan)}
              </b>
            </span>
          </div>
        ))}
        <p className="text-sm text-aurum-text-muted pt-1">
          {keluar > 0
            ? `${jumlah} · Gudang ${gudangChange(tambah, keluar)} pcs`
            : tambah > 0
              ? `${jumlah} · tambah Gudang ${tambah} pcs`
              : dariBatch
                ? "Cocok. Sudah masuk Gudang sejak produksinya dicatat, jadi tidak ditambah lagi."
                : "Tidak ada yang ditambah, semuanya sudah pernah masuk stok atau terjual."}
        </p>
      </div>
    </div>
  );
}

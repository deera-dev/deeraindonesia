import type { KodeReconciliation } from "../schema";

export function AutoKodeSummary({
  state,
  onEdit,
}: {
  state: KodeReconciliation;
  onEdit: () => void;
}) {
  const tambah = state.rows.reduce((a, r) => a + (Number(r.qtyDitambahkan) || 0), 0);
  return (
    <div className="border border-aurum-border">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-aurum-surface-raised">
        <p className="font-semibold text-sm text-aurum-text min-w-0 truncate">
          <span className="text-aurum-success">✓</span> {state.kode} — {state.nama}
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="text-[11px] font-body uppercase tracking-[0.12em] text-aurum-accent shrink-0"
        >
          Ubah
        </button>
      </div>
      <div className="px-3 py-2 space-y-0.5">
        {state.rows.map((r, i) => (
          <div key={i} className="flex justify-between gap-2 text-xs text-aurum-text">
            <span className="min-w-0 truncate">
              {r.size} · {r.warna === "_" ? "(tanpa warna)" : r.warna}
            </span>
            <span className="shrink-0">
              {r.qtyKartu} pcs → <b className="text-aurum-accent">+{r.qtyDitambahkan}</b>
            </span>
          </div>
        ))}
        <p className="text-[11px] text-aurum-text-muted pt-1">
          Kartu {state.cardsSum} pcs = Finance {state.jumlahFinance} pcs · tambah Gudang {tambah}{" "}
          pcs
        </p>
      </div>
    </div>
  );
}

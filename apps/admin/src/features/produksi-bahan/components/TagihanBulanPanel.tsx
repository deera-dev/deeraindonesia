import { useState } from "react";
import type { BahanItemRow, StatusBayar } from "../schema";
import {
  fmtBulan,
  fmtRp,
  fmtTanggalLengkap,
  groupTagihanPerBulan,
  hargaSatuanEfektif,
} from "../utils";
import TagihanShareModal from "./TagihanShareModal";

const STATUS_STYLE = {
  belum: {
    title: "Tagihan per Bulan (Belum Lunas)",
    border: "border-aurum-warning/30",
    bg: "bg-aurum-surface",
    label: "text-aurum-warning",
    total: "text-aurum-warning",
    borderTop: "border-aurum-warning/20",
    tempo: "text-aurum-warning",
  },
  lunas: {
    title: "Riwayat Lunas per Bulan",
    border: "border-aurum-success/30",
    bg: "bg-aurum-surface",
    label: "text-aurum-success",
    total: "text-aurum-success",
    borderTop: "border-aurum-success/20",
    tempo: "text-aurum-success",
  },
};

export default function TagihanBulanPanel({
  items,
  status = "belum",
}: {
  items: BahanItemRow[];
  status?: StatusBayar;
}) {
  const [open, setOpen] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const groups = groupTagihanPerBulan(items, status);
  const style = STATUS_STYLE[status];

  if (!groups.length) return null;
  const grandTotal = groups.reduce((s, g) => s + g.total, 0);

  return (
    <div className={`mb-4 border ${style.border} ${style.bg} overflow-hidden`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div>
          <p className={`font-body text-[10px] ${style.label}`}>{style.title}</p>
          <p className={`font-bold text-sm mt-0.5 ${style.total}`}>{fmtRp(grandTotal)}</p>
        </div>
        <span className={`text-xs ${style.label}`}>{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className={`border-t ${style.borderTop} px-4 pb-4 space-y-4 pt-3`}>
          {groups.map((g) => (
            <div key={g.bulan}>
              <div className="flex items-center justify-between mb-2 gap-2">
                <p className="font-body text-xs font-semibold text-aurum-text">
                  📅 Jatuh Tempo {fmtBulan(g.bulan + "-01")}
                </p>
                <span className={`font-bold text-sm ${style.total}`}>{fmtRp(g.total)}</span>
              </div>
              <div className="space-y-1.5">
                {g.items.map((r) => (
                  <div key={r.id} className="bg-aurum-bg border border-aurum-border px-3 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-aurum-text truncate">
                          {r.nama_bahan}
                          {r.motif ? (
                            <span className="font-normal text-aurum-text-muted"> / {r.motif}</span>
                          ) : (
                            ""
                          )}
                        </p>
                        <p className="text-[11px] text-aurum-text-muted">
                          Beli {fmtTanggalLengkap(r.tanggal)} ·{" "}
                          <span className={style.tempo}>
                            Tempo: {fmtTanggalLengkap(r.jatuh_tempo)}
                          </span>
                        </p>
                        <p className="text-[11px] text-aurum-text-muted/70">
                          {fmtRp(hargaSatuanEfektif(r))}/{r.satuan} × {r.jumlah} {r.satuan}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-aurum-text shrink-0">
                        {fmtRp(r.total_harga)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <button
            onClick={() => setShowShare(true)}
            className="w-full py-2.5 font-body text-xs border-2 border-aurum-accent/40 text-aurum-accent hover:bg-aurum-accent/10 transition"
          >
            📤 Bagikan / Simpan
          </button>
        </div>
      )}

      {showShare && <TagihanShareModal groups={groups} onClose={() => setShowShare(false)} />}
    </div>
  );
}

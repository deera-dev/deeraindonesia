import { type MouseEvent, useState } from "react";
import type { ProduksiBatch } from "../schema";
import { fmtDate, fmtRp } from "../utils";

export default function BatchCard({
  batch,
  onEdit,
  onDelete,
  onSync,
}: {
  batch: ProduksiBatch;
  onEdit: (batch: ProduksiBatch) => void;
  onDelete: (batch: ProduksiBatch) => void;
  onSync: (batch: ProduksiBatch) => Promise<unknown>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncErr, setSyncErr] = useState("");

  const belumTersinkron = !batch.bahan_dipakai || batch.bahan_dipakai.length === 0;

  async function handleSync(e: MouseEvent) {
    e.stopPropagation();
    setSyncing(true);
    setSyncErr("");
    try {
      await onSync(batch);
    } catch (err) {
      setSyncErr((err as Error).message ?? "Gagal sinkronkan bahan.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div data-record={batch.id} className="bg-aurum-surface border border-transparent">
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-aurum-text">{batch.kode_produk}</p>
            <p className="text-xs text-aurum-text-muted truncate">{batch.nama_produk}</p>
          </div>
          {batch.hpp_per_item > 0 && (
            <p className="shrink-0 text-xs font-semibold text-aurum-accent">
              {fmtRp(batch.hpp_per_item)}/baju
            </p>
          )}
        </div>

        <p className="text-xs text-aurum-text-muted">
          {batch.batch_no} · {fmtDate(batch.tanggal_produksi)} · {batch.total_kain} potong
        </p>

        {(batch.upah_jahit ?? 0) > 0 && (
          <p className="text-xs text-aurum-text-muted">
            Upah Jahit:{" "}
            <span className="font-medium text-aurum-text">{fmtRp(batch.upah_jahit)}/pcs</span>
          </p>
        )}

        {belumTersinkron && (
          <div className="flex items-center justify-between gap-2 bg-aurum-warning/10 border border-aurum-warning/30 px-2.5 py-2">
            <p className="text-[11px] text-aurum-warning leading-snug">
              ⚠ Pemakaian bahan belum tersinkron — tidak ikut terhitung di kolom
              &ldquo;Keluar&rdquo; Stok Bahan.
            </p>
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="shrink-0 px-2.5 py-1.5 text-[10px] font-body bg-aurum-warning text-white hover:bg-aurum-warning transition disabled:opacity-50"
            >
              {syncing ? "..." : "Sinkronkan"}
            </button>
          </div>
        )}
        {syncErr && <p className="text-[11px] text-aurum-danger leading-snug">{syncErr}</p>}

        <div className="flex gap-2 pt-1">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex-1 py-2 text-xs font-body border border-aurum-border text-aurum-text-muted hover:text-aurum-text transition"
          >
            {expanded ? "Tutup" : "Detail"}
          </button>
          <button
            onClick={() => onEdit(batch)}
            className="px-3 py-2 text-xs font-body border border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(batch)}
            className="px-3 py-2 text-xs border border-aurum-border text-aurum-danger hover:text-aurum-danger transition"
          >
            ×
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-aurum-border px-4 pb-4 space-y-3">
          {batch.sizes?.map((s, si) => (
            <div key={si}>
              <p className="text-xs font-semibold text-aurum-text mt-2">{s.size}</p>
              {s.warna?.map((w, wi) => (
                <p key={wi} className="text-xs text-aurum-text-muted pl-2">
                  {w.warna === "_" ? "(tanpa warna)" : w.warna}: {w.qty} potong
                </p>
              ))}
            </div>
          ))}
          {(batch.bahan_dipakai?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs font-body text-aurum-text-muted mt-3 mb-1">Bahan Dipakai</p>
              {batch.bahan_dipakai.map((b, bi) => (
                <p key={bi} className="text-xs text-aurum-text">
                  {b.nama_bahan}: {b.jumlah} {b.satuan}
                </p>
              ))}
            </div>
          )}
          {batch.catatan && (
            <p className="text-xs text-aurum-text-muted italic mt-2">{batch.catatan}</p>
          )}
        </div>
      )}
    </div>
  );
}

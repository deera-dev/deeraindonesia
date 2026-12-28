import { ConfirmDialog } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtFullKirim, useCmtSetoranFull, useDeleteCmtFullKirim } from "../hooks";
import KirimBahanForm from "./KirimBahanForm";
import SetoranFullForm from "./SetoranFullForm";

export default function CmtFullTab() {
  const { rows: kirimRows, loading: loadingKirim } = useCmtFullKirim();
  const deleteKirimBahan = useDeleteCmtFullKirim();
  const { rows: setoranRows, loading: loadingSetoran } = useCmtSetoranFull();
  const [showKirimForm, setShowKirimForm] = useState(false);
  const [showSetoranForm, setShowSetoranForm] = useState(false);

  const [hapusId, setHapusId] = useState<string | null>(null);
  const [menghapus, setMenghapus] = useState(false);

  useSearchTarget("/produksi/vendor#full", ({ open }) => {
    if (open) highlightRecord(open);
  });

  async function handleDeleteKirim() {
    if (!hapusId) return;
    setMenghapus(true);
    try {
      await deleteKirimBahan(hapusId);
      toast.success("Catatan pengiriman bahan dihapus.");
      setHapusId(null);
    } catch (err) {
      toast.error(friendlyError("menghapus catatan pengiriman bahan", err));
    } finally {
      setMenghapus(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-body text-[10px] text-aurum-text-muted mb-2">Bahan Dikirim ke Vendor</p>
        <button
          type="button"
          onClick={() => setShowKirimForm(true)}
          className="w-full mb-3 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
        >
          + Kirim Bahan ke Vendor
        </button>

        {loadingKirim ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
        ) : kirimRows.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-4">
            Belum ada bahan yang dikirim.
          </p>
        ) : (
          <div className="space-y-3">
            {kirimRows.map((r) => (
              <div
                key={r.id}
                data-record={r.id}
                className="bg-aurum-surface border border-transparent p-3 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-aurum-text truncate">
                      {r.nama_vendor}
                    </p>
                    <p className="text-[11px] text-aurum-text-muted/70">
                      {r.tanggal_kirim}
                      {r.estimasi_selesai ? ` · estimasi ${r.estimasi_selesai}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHapusId(r.id)}
                    className="shrink-0 text-xs font-body text-aurum-danger"
                  >
                    Hapus
                  </button>
                </div>
                <div className="text-[11px] text-aurum-text-muted space-y-0.5">
                  {(r.bahan ?? []).map((b, i) => (
                    <p key={i}>
                      {b.nama_bahan} — {b.jumlah} {b.satuan}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="font-body text-[10px] text-aurum-text-muted mb-2">Barang Jadi Diterima</p>
        <button
          type="button"
          onClick={() => setShowSetoranForm(true)}
          className="w-full mb-3 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
        >
          + Terima dari CMT Full
        </button>

        {loadingSetoran ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
        ) : setoranRows.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-4">
            Belum ada setoran CMT Full.
          </p>
        ) : (
          <div className="space-y-3">
            {setoranRows.map((r) => (
              <div
                key={r.id}
                data-record={r.id}
                className="bg-aurum-surface border border-transparent p-3 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-aurum-text truncate">
                      {r.nama_vendor}
                    </p>
                    <p className="text-[11px] text-aurum-text-muted/70">
                      {r.kode_produk} · {r.tanggal_setor}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-body tabular-nums text-aurum-accent">
                    {Number(r.total_upah || 0).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="text-[11px] text-aurum-text-muted space-y-0.5">
                  {(r.items ?? []).map((it, i) => (
                    <p key={i}>
                      {it.size} · {it.warna === "_" ? "(tanpa warna)" : it.warna} — {it.qty} pcs
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showKirimForm && <KirimBahanForm onClose={() => setShowKirimForm(false)} />}
      {showSetoranForm && <SetoranFullForm onClose={() => setShowSetoranForm(false)} />}
      <ConfirmDialog
        open={hapusId !== null}
        title="Hapus kiriman bahan?"
        message="Catatan ini akan dihapus dari daftar bahan yang dikirim ke vendor."
        confirmLabel="Ya, Hapus"
        danger
        loading={menghapus}
        onConfirm={handleDeleteKirim}
        onCancel={() => setHapusId(null)}
      />
    </div>
  );
}

import { NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useSetorKirimCmtJahit } from "../hooks";
import type { KirimGroup } from "../schema";

export default function SetorModal({ group, onClose }: { group: KirimGroup; onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const { setorKirim, submitting } = useSetorKirimCmtJahit();
  const pendingRows = group.rows.filter((r) => r.status === "dikirim");
  const [qtyByRow, setQtyByRow] = useState<Record<string, string>>(() =>
    Object.fromEntries(pendingRows.map((r) => [r.id, String(r.qty)])),
  );
  const [tanggalSetor, setTanggalSetor] = useState(() => new Date().toISOString().slice(0, 10));
  const [catatan, setCatatan] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const itemsSetor = pendingRows.map((r) => ({
      id: r.id,
      qtySetor: Number(qtyByRow[r.id]) || 0,
    }));
    try {
      await setorKirim({
        kirimNo: group.kirimNo,
        tanggalSetor,
        itemsSetor,
        catatan,
      });
      toast.success("Setoran CMT dicatat — akan otomatis jadi acuan Finishing.");
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan setoran CMT", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border border-aurum-border shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
            <h2 className="font-display text-aurum-accent text-lg">
              Setor dari {group.namaVendor}
            </h2>
            <button
              aria-label="Tutup"
              type="button"
              onClick={onClose}
              className="text-aurum-text-muted text-xl leading-none"
            >
              ×
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-aurum-text-muted">Tanggal Setor *</label>
              <input
                type="date"
                required
                value={tanggalSetor}
                onChange={(e) => setTanggalSetor(e.target.value)}
                className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-aurum-text-muted">
                Koreksi qty kalau beda dari yang dikirim
              </p>
              {pendingRows.map((r) => (
                <div key={r.id} className="flex items-center gap-2 bg-aurum-surface-raised p-2.5">
                  <span className="flex-1 text-sm text-aurum-text truncate">
                    {r.kode_produk} · {r.size} · {r.warna === "_" ? "(tanpa warna)" : r.warna}
                  </span>
                  <span className="text-xs text-aurum-text-muted/70">kirim {r.qty}</span>
                  <NumberField
                    kind="integer"
                    min={0}
                    data-testid={`setor-qty-${r.id}`}
                    value={qtyByRow[r.id] ?? ""}
                    onChange={(v) => setQtyByRow((p) => ({ ...p, [r.id]: v }))}
                    className="w-20 border border-aurum-border bg-aurum-surface px-2 py-1.5 text-sm text-aurum-text"
                  />
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <label className="text-xs text-aurum-text-muted">Catatan</label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
              />
            </div>
          </div>

          <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-sm font-body border border-aurum-border text-aurum-text"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "Simpan Setoran"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtVendors, useCreateCmtFullKirim, useSaveCmtVendor } from "../hooks";
import type { BahanKirimItem } from "../schema";
import { findCmtVendor, newBahanItem } from "../utils";
import VendorInput from "./VendorInput";

const SATUAN_OPTIONS = ["yard", "meter", "cm", "kg", "lembar", "roll"];

export default function KirimBahanForm({ onClose }: { onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const { createKirimBahan, creating } = useCreateCmtFullKirim();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();

  const [namaVendor, setNamaVendor] = useState("");
  const [tanggalKirim, setTanggalKirim] = useState(() => new Date().toISOString().slice(0, 10));
  const [estimasiSelesai, setEstimasiSelesai] = useState("");
  const [catatan, setCatatan] = useState("");
  const [bahan, setBahan] = useState<BahanKirimItem[]>([newBahanItem()]);

  const setItem = <K extends keyof BahanKirimItem>(i: number, k: K, v: BahanKirimItem[K]) =>
    setBahan((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanBahan = bahan.filter((b) => b.nama_bahan.trim() && Number(b.jumlah) > 0);
    if (cleanBahan.length === 0) {
      toast.error("Isi minimal 1 bahan dengan jumlah > 0.");
      return;
    }
    try {
      const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
      await createKirimBahan({
        namaVendor: nama,
        tanggalKirim,
        estimasiSelesai,
        bahan: cleanBahan,
        catatan,
      });
      toast.success("Pengiriman bahan ke CMT dicatat.");
      saveVendor({ nama }).catch(() => {});
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan pengiriman bahan", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border border-aurum-border shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
            <h2 className="font-display text-aurum-accent text-lg">Kirim Bahan ke CMT</h2>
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
            <VendorInput vendors={vendors} nama={namaVendor} onNamaChange={setNamaVendor} />
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-aurum-text-muted">Tgl Kirim *</label>
                <input
                  type="date"
                  required
                  value={tanggalKirim}
                  onChange={(e) => setTanggalKirim(e.target.value)}
                  className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-aurum-text-muted">Estimasi Selesai</label>
                <input
                  type="date"
                  value={estimasiSelesai}
                  onChange={(e) => setEstimasiSelesai(e.target.value)}
                  className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-aurum-text-muted">Bahan yang dikirim</p>
              <p className="text-[11px] text-aurum-text-muted/70">
                Belum ada kode produk di tahap ini — kode & breakdown diisi nanti pas CMT setor
                barang jadi.
              </p>
              {bahan.map((b, i) => (
                <div key={i} className="bg-aurum-surface-raised p-2.5 space-y-2">
                  <input
                    type="text"
                    placeholder="Nama bahan (cth: Wolfis)"
                    value={b.nama_bahan}
                    onChange={(e) => setItem(i, "nama_bahan", e.target.value)}
                    className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                  />
                  <input
                    type="text"
                    placeholder="Kode bahan (opsional)"
                    value={b.kode_bahan ?? ""}
                    onChange={(e) => setItem(i, "kode_bahan", e.target.value)}
                    className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={b.satuan}
                      onChange={(e) => setItem(i, "satuan", e.target.value)}
                      className="border border-aurum-border bg-aurum-surface px-2 py-2 text-sm text-aurum-text"
                    >
                      {SATUAN_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <NumberField
                      kind="decimal"
                      min={0}
                      placeholder="Jumlah"
                      value={b.jumlah}
                      onChange={(v) => setItem(i, "jumlah", v)}
                      className="border border-aurum-border bg-aurum-surface px-2 py-2 text-sm text-aurum-text"
                    />
                  </div>
                  {bahan.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBahan((p) => p.filter((_, idx) => idx !== i))}
                      className="text-xs font-body text-aurum-danger"
                    >
                      − Hapus
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setBahan((p) => [...p, newBahanItem()])}
                className="font-body text-xs text-aurum-accent"
              >
                + Tambah bahan
              </button>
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
              disabled={creating}
              className="flex-1 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {creating ? "Menyimpan..." : "Kirim"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

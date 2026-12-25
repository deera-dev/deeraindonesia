import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtVendors, useCreateSetoranFull, useSaveCmtVendor, useUpahVendor } from "../hooks";
import type { SetoranFullItem } from "../schema";
import { calcTotalUpahSetoranFull, findCmtVendor, newSetoranFullItem } from "../utils";
import VendorInput from "./VendorInput";

export default function SetoranFullForm({ onClose }: { onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const { products } = useProducts();
  const { createSetoranFull, creating } = useCreateSetoranFull();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();

  const [namaVendor, setNamaVendor] = useState("");
  const [kodeProduk, setKodeProduk] = useState("");
  const [tanggalSetor, setTanggalSetor] = useState(() => new Date().toISOString().slice(0, 10));
  const { hargaUpah, otomatis: upahOtomatis, ubahUpah, isiDariVendor } = useUpahVendor();
  const [catatan, setCatatan] = useState("");
  const [items, setItems] = useState<SetoranFullItem[]>([newSetoranFullItem()]);

  const produk = products?.find((p) => p.kode === kodeProduk);
  const sizeOpts = (produk?.variants ?? []).map((v) => v.size).filter(Boolean);
  const warnaOpts = produk?.warna ?? [];
  const totalUpah = calcTotalUpahSetoranFull(items, hargaUpah);

  const setItem = <K extends keyof SetoranFullItem>(i: number, k: K, v: SetoranFullItem[K]) =>
    setItems((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
      await createSetoranFull({
        namaVendor: nama,
        kodeProduk,
        namaProduk: produk?.nama ?? "",
        tanggalSetor,
        hargaUpah,
        items,
        catatan,
      });
      toast.success("Setoran CMT Full dicatat — stok Gudang bertambah.");
      saveVendor({ nama }).catch(() => {});
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan setoran CMT Full", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
            <h2 className="font-display text-aurum-accent text-lg">Terima Setoran CMT Full</h2>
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
            <VendorInput
              vendors={vendors}
              nama={namaVendor}
              onNamaChange={setNamaVendor}
              onVendorMatch={isiDariVendor}
            />
            <div className="space-y-1">
              <label className="text-xs text-aurum-text-muted">Kode Produk *</label>
              <input
                type="text"
                list="setoran-full-kode"
                required
                value={kodeProduk}
                onChange={(e) => setKodeProduk(e.target.value)}
                placeholder="— Pilih/cari kode —"
                className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                autoComplete="off"
              />
              <datalist id="setoran-full-kode">
                {(products ?? []).map((p) => (
                  <option key={p.kode} value={p.kode} label={`${p.kode} — ${p.nama}`} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-aurum-text-muted">Tgl Setor *</label>
                <input
                  type="date"
                  required
                  value={tanggalSetor}
                  onChange={(e) => setTanggalSetor(e.target.value)}
                  className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-aurum-text-muted">
                  Upah/pcs (opsional — bisa diisi nanti)
                </label>
                <input
                  type="number"
                  min="0"
                  value={hargaUpah}
                  onChange={(e) => ubahUpah(e.target.value)}
                  placeholder="Belum sepakat harga? Kosongkan dulu"
                  className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                />
                {upahOtomatis && (
                  <p className="text-[11px] text-aurum-text-muted/70">
                    Terisi otomatis dari upah terakhir vendor ini. Bisa diubah.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-aurum-text-muted">Breakdown size/warna</p>
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-3 gap-2 bg-aurum-surface-raised p-2.5">
                  <select
                    value={it.size}
                    onChange={(e) => setItem(i, "size", e.target.value)}
                    className="border border-aurum-border bg-aurum-surface px-2 py-2 text-sm text-aurum-text"
                  >
                    <option value="">Ukuran</option>
                    {(sizeOpts.length ? sizeOpts : SIZE_PRESETS.map((s) => s.size)).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={it.warna}
                    onChange={(e) => setItem(i, "warna", e.target.value)}
                    className="border border-aurum-border bg-aurum-surface px-2 py-2 text-sm text-aurum-text"
                  >
                    <option value="">{warnaOpts.length ? "Warna" : "(tanpa warna)"}</option>
                    {warnaOpts.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Qty"
                    value={it.qty}
                    onChange={(e) => setItem(i, "qty", e.target.value)}
                    className="border border-aurum-border bg-aurum-surface px-2 py-2 text-sm text-aurum-text"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setItems((p) => [...p, newSetoranFullItem()])}
                className="font-body text-xs text-aurum-accent"
              >
                + Tambah baris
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

            {totalUpah > 0 && (
              <p className="text-sm font-semibold text-aurum-text text-right border-t border-aurum-border pt-3">
                Total Upah:{" "}
                <span className="text-aurum-accent">{totalUpah.toLocaleString("id-ID")}</span>
              </p>
            )}
          </div>

          <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-sm font-body border-2 border-aurum-border text-aurum-text"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="flex-1 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {creating ? "Menyimpan..." : "Simpan & Tambah Stok"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

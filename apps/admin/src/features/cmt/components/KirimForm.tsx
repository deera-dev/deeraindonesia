import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import {
  useAvailablePotongan,
  useCmtVendors,
  useCreateKirimCmtJahit,
  useSaveCmtVendor,
  useUpahVendor,
} from "../hooks";
import type { JahitCardAvailable } from "../schema";
import { bisaDikirimCmt, findCmtVendor } from "../utils";
import VendorInput from "./VendorInput";

interface Block {
  kode_produk: string;
  nama_produk: string;
  cards: JahitCardAvailable[] | null;
  fetching: boolean;
}

function newBlock(): Block {
  return { kode_produk: "", nama_produk: "", cards: null, fetching: false };
}

export default function KirimForm({ onClose }: { onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const { products } = useProducts();
  const { fetchPotongan } = useAvailablePotongan();
  const { createKirim, creating } = useCreateKirimCmtJahit();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();

  const [namaVendor, setNamaVendor] = useState("");
  const [lokasiVendor, setLokasiVendor] = useState("");
  const [tanggalKirim, setTanggalKirim] = useState(() => new Date().toISOString().slice(0, 10));
  const [estimasiSelesai, setEstimasiSelesai] = useState("");
  const { hargaUpah, otomatis: upahOtomatis, ubahUpah, isiDariVendor } = useUpahVendor();
  const [catatan, setCatatan] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([newBlock()]);

  const setBlock = (i: number, patch: Partial<Block>) =>
    setBlocks((p) => p.map((b, idx) => (idx === i ? { ...b, ...patch } : b)));

  async function handleKodeChange(i: number, kode: string) {
    const produk = products?.find((p) => p.kode === kode);
    setBlock(i, { kode_produk: kode, nama_produk: produk?.nama ?? "", cards: null });
    if (!produk) return;
    setBlock(i, { fetching: true });
    try {
      const cards = await fetchPotongan(kode);
      setBlock(i, { cards, fetching: false });
    } catch (err) {
      toast.error(friendlyError("mengambil buku potongan", err));
      setBlock(i, { cards: [], fetching: false });
    }
  }

  const allCards = blocks.flatMap((b) => (b.cards ?? []).filter(bisaDikirimCmt));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (allCards.length === 0) {
      toast.error("Pilih minimal 1 kode yang punya potongan tersedia.");
      return;
    }
    const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
    try {
      await createKirim({
        namaVendor: nama,
        tanggalKirim,
        estimasiSelesai,
        hargaUpah,
        catatan,
        cards: allCards,
      });
      toast.success("Pengiriman ke CMT dicatat.");
      try {
        await saveVendor({ nama, lokasi: lokasiVendor });
      } catch {
        if (lokasiVendor.trim())
          toast.error("Kiriman tersimpan, tapi lokasi vendor belum tersimpan.");
      }
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan pengiriman ke CMT", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
            <h2 className="font-display text-aurum-accent text-lg">Kirim Potongan ke CMT</h2>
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
              onVendorMatch={isiDariVendor}
              nama={namaVendor}
              onNamaChange={setNamaVendor}
              lokasi={lokasiVendor}
              onLokasiChange={setLokasiVendor}
            />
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

            <div className="space-y-2">
              <p className="text-xs text-aurum-text-muted">Produk yang dikirim</p>
              <p className="text-[11px] text-aurum-text-muted/70">
                Warna & qty otomatis ikut buku potongan — tidak perlu diketik ulang.
              </p>
              {blocks.map((b, i) => (
                <div key={i} className="bg-aurum-surface-raised p-2.5 space-y-2">
                  <input
                    type="text"
                    list={`kirim-kode-${i}`}
                    data-testid={`kirim-kode-${i}`}
                    value={b.kode_produk}
                    onChange={(e) => handleKodeChange(i, e.target.value)}
                    placeholder="— Pilih/cari kode —"
                    className="w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text"
                    autoComplete="off"
                  />
                  <datalist id={`kirim-kode-${i}`}>
                    {(products ?? []).map((p) => (
                      <option key={p.kode} value={p.kode} label={`${p.kode} — ${p.nama}`} />
                    ))}
                  </datalist>

                  {b.fetching && (
                    <p className="text-[11px] text-aurum-text-muted/70">Memuat buku potongan...</p>
                  )}
                  {!b.fetching && b.cards != null && !b.cards.some(bisaDikirimCmt) && (
                    <p className="text-[11px] text-aurum-warning">
                      Tidak ada potongan tersedia untuk kode ini.
                    </p>
                  )}
                  {!b.fetching && b.cards != null && b.cards.length > 0 && (
                    <div className="space-y-0.5 text-[11px] text-aurum-text-muted">
                      {b.cards.map((c) =>
                        bisaDikirimCmt(c) ? (
                          <p key={c.id}>
                            {c.size} · {c.warna === "_" ? "(tanpa warna)" : c.warna} — {c.qty} pcs
                          </p>
                        ) : (
                          <p key={c.id} className="text-aurum-text-muted/60">
                            <span className="line-through">
                              {c.size} · {c.warna === "_" ? "(tanpa warna)" : c.warna} — {c.qty} pcs
                            </span>{" "}
                            · sudah diterima tim jahit sendiri, tidak ikut dikirim ke CMT
                          </p>
                        ),
                      )}
                    </div>
                  )}

                  {blocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBlocks((p) => p.filter((_, idx) => idx !== i))}
                      className="text-xs font-body text-aurum-danger"
                    >
                      − Hapus
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setBlocks((p) => [...p, newBlock()])}
                className="font-body text-xs text-aurum-accent"
              >
                + Tambah produk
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
              className="flex-1 py-3 text-sm font-body border-2 border-aurum-border text-aurum-text"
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

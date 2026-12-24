import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useApplyKoreksiStok, usePolaBukuPotongan, useStokWarnaRows } from "../hooks";
import { buildTargetWarna, KOREKSI_LOC_LABEL, planKoreksiStok } from "../utils";

interface KoreksiStokModalProps {
  kode: string;
  nama?: string | null;
  size: string;
  target: number;
  currentTotal: number;
  onClose: () => void;
}

export default function KoreksiStokModal({
  kode,
  nama,
  size,
  target,
  currentTotal,
  onClose,
}: KoreksiStokModalProps) {
  useBackButtonClose(true, onClose);
  const { rows, loading: loadingRows } = useStokWarnaRows(kode, size);
  const { pola, loading: loadingPola } = usePolaBukuPotongan(kode);
  const loading = loadingRows || loadingPola;
  const { apply, applying } = useApplyKoreksiStok();
  const deficit = Math.max(0, (currentTotal ?? 0) - (target ?? 0));
  const targetWarna = pola ? buildTargetWarna(pola, kode, size) : null;
  const { changes, sisaKurang, pakaiPola } = planKoreksiStok(rows, deficit, { targetWarna });

  async function handleTerapkan() {
    try {
      await apply({ kode, size, rows, changes, productMeta: { nama } });
      toast.success(`Stok ${size} dikoreksi ke ${(target ?? 0) - sisaKurang}.`);
      onClose();
    } catch (err) {
      toast.error(`Gagal koreksi stok: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-skin-card w-full max-w-md h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
          <h2 className="text-sm tracking-[0.1em] uppercase text-skin-text font-semibold">
            Koreksi Stok — {size}
          </h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-skin-text3 hover:text-skin-text text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-sm text-skin-text2 leading-relaxed">
            Stok tercatat <strong>{currentTotal}</strong>, seharusnya <strong>{target}</strong>.
            Akan dikurangi <strong>{deficit}</strong> secara rata antar warna, dimulai dari stok
            Gudang, baru lokasi lain kalau Gudang tidak cukup.
          </p>
          {!loading && deficit > 0 && (
            <p className="text-xs text-skin-text3 leading-relaxed">
              {pakaiPola
                ? "Pembagian mengikuti Buku Potongan: warna yang paling kelebihan dibanding potongan dikurangi terjual dipotong duluan."
                : "Buku Potongan ukuran ini belum lengkap, jadi warna yang stoknya paling banyak dipotong duluan sampai rata."}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-skin-text4">Memuat data stok...</p>
          ) : changes.length === 0 ? (
            <p className="text-sm text-skin-text4">
              Tidak ada stok yang bisa dikurangi untuk ukuran ini.
            </p>
          ) : (
            <div className="divide-y divide-skin-bdr-lt border border-skin-bdr-lt">
              {changes.map((c, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-skin-text2">
                    {c.warna === "_" ? "Tanpa warna" : c.warna} · {KOREKSI_LOC_LABEL[c.location]}
                  </span>
                  <span className="font-semibold text-skin-text">
                    {c.from} → {c.to}
                  </span>
                </div>
              ))}
            </div>
          )}

          {sisaKurang > 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-2 leading-relaxed">
              ⚠ Stok yang ada tidak cukup — hanya bisa dikurangi {deficit - sisaKurang} dari{" "}
              {deficit} yang dibutuhkan. Sisa {sisaKurang} kemungkinan karena kesalahan di data lain
              (Terjual/Dikirim/ Produksi), bukan di Stok.
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-skin-bdr p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={applying}
            className="flex-1 py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-text3 border border-skin-bdr hover:text-skin-text hover:border-skin-text transition disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleTerapkan}
            disabled={applying || loading || changes.length === 0}
            className="flex-1 py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-40"
          >
            {applying ? "Menerapkan..." : "Terapkan"}
          </button>
        </div>
      </div>
    </div>
  );
}

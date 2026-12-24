import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { BenarkanHasil } from "../api";
import type { BenarkanItem, ringkasPilihan } from "../utils";
import AmbilInfo from "./AmbilInfo";

type Ringkasan = ReturnType<typeof ringkasPilihan>;

const STATUS_LABEL: Record<BenarkanHasil["status"], string> = {
  berhasil: "Berhasil",
  berubah: "Dilewati, stok sudah berubah sejak dicek",
  kosong: "Dilewati, tidak ada stok yang bisa dikurangi",
  gagal: "Gagal",
};

function Ringkasan({ ringkasan }: { ringkasan: Ringkasan }) {
  return (
    <div className="flex flex-wrap gap-2 text-center">
      <div className="flex-1 min-w-[90px] border border-skin-bdr-lt px-2 py-2">
        <p className="text-[10px] uppercase tracking-[0.06em] text-skin-text3">Produk</p>
        <p className="text-lg font-bold text-skin-text">{ringkasan.produk}</p>
      </div>
      <div className="flex-1 min-w-[90px] border border-skin-bdr-lt px-2 py-2">
        <p className="text-[10px] uppercase tracking-[0.06em] text-skin-text3">Ukuran</p>
        <p className="text-lg font-bold text-skin-text">{ringkasan.ukuran}</p>
      </div>
      <div className="flex-1 min-w-[90px] border border-skin-bdr-lt px-2 py-2">
        <p className="text-[10px] uppercase tracking-[0.06em] text-skin-text3">Stok dikurangi</p>
        <p className="text-lg font-bold text-amber-600">{ringkasan.totalKurang} pcs</p>
      </div>
    </div>
  );
}

export default function KonfirmasiModal({
  items,
  ringkasan,
  hanyaGudang = false,
  applying,
  progress,
  hasil,
  onConfirm,
  onClose,
}: {
  items: BenarkanItem[];
  ringkasan: Ringkasan;
  hanyaGudang?: boolean;
  applying: boolean;
  progress: { done: number; total: number } | null;
  hasil: BenarkanHasil[] | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const selesai = !!hasil;
  const tutup = applying ? () => {} : onClose;
  useBackButtonClose(true, tutup);
  const hitung = (s: BenarkanHasil["status"]) => (hasil ?? []).filter((h) => h.status === s).length;

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={tutup} />
      <div className="relative bg-skin-card w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
          <h2 className="text-sm tracking-[0.1em] uppercase text-skin-text font-semibold">
            {selesai ? "Hasil Benarkan Stok" : "Periksa Sebelum Simpan"}
          </h2>
          <button
            onClick={tutup}
            disabled={applying}
            className="text-skin-text3 hover:text-skin-text text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {selesai ? (
            <>
              <p className="text-sm text-skin-text2" data-testid="hasil-ringkas">
                {hitung("berhasil")} berhasil dibenarkan
                {hitung("berubah") + hitung("kosong") > 0
                  ? `, ${hitung("berubah") + hitung("kosong")} dilewati`
                  : ""}
                {hitung("gagal") > 0 ? `, ${hitung("gagal")} gagal` : ""}. Semua perubahan tercatat
                di Riwayat sebagai Koreksi Stok.
              </p>
              <div className="divide-y divide-skin-bdr-lt border border-skin-bdr-lt">
                {(hasil ?? []).map((h) => (
                  <div
                    key={h.id}
                    className="px-3 py-2 text-sm flex flex-wrap justify-between gap-x-3"
                  >
                    <span className="text-skin-text">
                      {h.kode} · {h.size}
                    </span>
                    <span
                      className={
                        h.status === "berhasil"
                          ? "text-emerald-600"
                          : h.status === "gagal"
                            ? "text-red-600"
                            : "text-amber-600"
                      }
                    >
                      {h.status === "berhasil" ? `${h.dari} → ${h.ke}` : STATUS_LABEL[h.status]}
                      {h.status === "berubah" ? ` (sekarang ${h.stokSekarang})` : ""}
                      {h.status === "gagal" && h.pesan ? `: ${h.pesan}` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <Ringkasan ringkasan={ringkasan} />
              <p className="text-sm text-skin-text2 leading-relaxed">
                {hanyaGudang
                  ? "Hanya stok Gudang yang dikurangi. "
                  : "Gudang dikurangi dulu, lalu Cideng, Tegalgubug, dan Ngorder kalau Gudang kurang. "}
                Stok di bawah akan dikurangi ke angka seharusnya (Produksi − Terjual + Retur −
                Dikirim). Sebelum disimpan, stok tiap ukuran dicek ulang. Kalau sudah berubah sejak
                halaman ini dibuka, ukuran itu dilewati.
              </p>
              {ringkasan.sisaKurang > 0 && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-2">
                  {hanyaGudang
                    ? `⚠ ${ringkasan.sisaKurang} pcs tidak dikurangi karena stok Gudang tidak cukup. Stok pasar tidak diubah, sisa itu perlu dicek manual.`
                    : `⚠ ${ringkasan.sisaKurang} pcs tidak bisa dikurangi karena stoknya tidak cukup. Sisa itu kemungkinan salah di data Terjual, Dikirim, atau Produksi.`}
                </p>
              )}
              <div className="divide-y divide-skin-bdr-lt border border-skin-bdr-lt">
                {items.map((it) => (
                  <div key={it.id} className="px-3 py-2 space-y-1">
                    <div className="text-sm flex flex-wrap justify-between gap-x-3">
                      <span className="text-skin-text">
                        {it.kode} · {it.size}
                      </span>
                      <span className="font-semibold text-skin-text">
                        {it.stok} → {it.hasilAkhir}
                      </span>
                    </div>
                    <AmbilInfo ambil={it.ambil} />
                  </div>
                ))}
              </div>
              {applying && progress && (
                <div className="space-y-1" data-testid="progres">
                  <div className="h-1.5 bg-skin-bdr-lt">
                    <div
                      className="h-full bg-skin-accent transition-all"
                      style={{ width: `${(progress.done / progress.total) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-skin-text3">
                    Menyimpan {progress.done} dari {progress.total}...
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-skin-bdr p-4 flex gap-2">
          {selesai ? (
            <button
              onClick={onClose}
              className="flex-1 py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition"
            >
              Selesai
            </button>
          ) : (
            <>
              <button
                onClick={onClose}
                disabled={applying}
                className="flex-1 py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-text3 border border-skin-bdr hover:text-skin-text hover:border-skin-text transition disabled:opacity-40"
              >
                Batal
              </button>
              <button
                onClick={onConfirm}
                disabled={applying || items.length === 0}
                className="flex-1 py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-40"
              >
                {applying ? "Menyimpan..." : `Benarkan ${items.length} Ukuran`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

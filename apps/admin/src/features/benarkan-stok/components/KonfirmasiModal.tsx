import { Button, Modal, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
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

const listInColumns = "grid grid-cols-2 gap-x-8 [&>li]:border-t [&>li]:border-aurum-border";
const line = "py-2 flex items-start justify-between gap-3 text-[15px]";

function Hasil({ hasil, list }: { hasil: BenarkanHasil[]; list: string }) {
  const hitung = (s: BenarkanHasil["status"]) => hasil.filter((h) => h.status === s).length;
  const dilewati = hitung("berubah") + hitung("kosong");
  return (
    <>
      <p data-testid="hasil-ringkas">
        {hitung("berhasil")} berhasil dibenarkan
        {dilewati > 0 ? `, ${dilewati} dilewati` : ""}
        {hitung("gagal") > 0 ? `, ${hitung("gagal")} gagal` : ""}. Semua perubahan tercatat di
        Riwayat sebagai Koreksi Stok.
      </p>
      <ul className={list}>
        {hasil.map((h) => (
          <li key={h.id} className={line}>
            <span className="shrink-0 font-bold">
              {h.kode} <span className="text-sm text-aurum-text-muted">{h.size}</span>
            </span>
            <span
              className={`text-right font-semibold tabular-nums ${
                h.status === "berhasil"
                  ? "text-aurum-success"
                  : h.status === "gagal"
                    ? "text-aurum-danger"
                    : "text-aurum-warning"
              }`}
            >
              {h.status === "berhasil" ? `${h.dari} → ${h.ke}` : STATUS_LABEL[h.status]}
              {h.status === "berubah" ? ` (sekarang ${h.stokSekarang})` : ""}
              {h.status === "gagal" && h.pesan ? `: ${h.pesan}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </>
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
  /** A long list fills two columns, so more of it is checked at a glance. */
  const wide = useWideScreen(TABLE_WIDTH) && (hasil ?? items).length > 6;
  const list = wide ? listInColumns : "divide-y divide-aurum-border";
  return (
    <Modal
      open
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      title={hasil ? "Hasil benarkan stok" : "Periksa sebelum simpan"}
      subtitle={
        hasil
          ? undefined
          : `${ringkasan.ukuran} ukuran dari ${ringkasan.produk} produk, kurang ${ringkasan.totalKurang} pcs`
      }
      onClose={() => !applying && onClose()}
      footer={
        hasil ? (
          <Button className="flex-1 lg:flex-none lg:ml-auto lg:min-w-[180px]" onClick={onClose}>
            Selesai
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={applying}>
              Batal
            </Button>
            <Button
              variant="highlight"
              className="flex-1 lg:flex-none lg:ml-auto lg:min-w-[220px]"
              onClick={onConfirm}
              loading={applying}
              disabled={items.length === 0}
            >
              {applying
                ? progress
                  ? `Menyimpan ${progress.done} dari ${progress.total}...`
                  : "Menyimpan..."
                : `Benarkan ${items.length} ukuran`}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-3 font-body text-base text-aurum-text">
        {hasil ? (
          <Hasil hasil={hasil} list={list} />
        ) : (
          <>
            <p>
              {hanyaGudang
                ? "Hanya stok Gudang yang dikurangi. "
                : "Gudang dikurangi dulu, lalu Cideng, Tegalgubug, dan Ngorder kalau Gudang kurang. "}
              Stok tiap ukuran dicek ulang sebelum disimpan. Yang sudah berubah sejak halaman ini
              dibuka dilewati.
            </p>
            {ringkasan.sisaKurang > 0 && (
              <p className="p-3 rounded-2xl bg-aurum-warning-soft text-sm font-semibold text-aurum-warning">
                {hanyaGudang
                  ? `${ringkasan.sisaKurang} pcs tidak dikurangi karena stok Gudang tidak cukup. Stok pasar tidak diubah, sisa itu perlu dicek manual.`
                  : `${ringkasan.sisaKurang} pcs tidak bisa dikurangi karena stoknya tidak cukup. Sisa itu kemungkinan salah di data terjual, dikirim, atau produksi.`}
              </p>
            )}
            <ul className={list}>
              {items.map((it) => (
                <li key={it.id} className={line}>
                  <span className="min-w-0">
                    <span className="font-bold">{it.kode}</span> <RowMeta>{it.size}</RowMeta>
                    <AmbilInfo ambil={it.ambil} />
                  </span>
                  <span className="shrink-0 font-extrabold tabular-nums">
                    {it.stok} → {it.hasilAkhir}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}

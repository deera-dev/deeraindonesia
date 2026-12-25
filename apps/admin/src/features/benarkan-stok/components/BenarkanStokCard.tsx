import { cldUrl } from "@deera/shared/lib/cloudinary";
import type { BenarkanBase, BenarkanItem } from "../utils";
import AmbilInfo from "./AmbilInfo";
import WarnaDetail from "./WarnaDetail";

function Angka({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="flex-1 min-w-[64px] bg-aurum-bg border border-aurum-border px-2 py-1.5 text-center">
      <p className="text-[10px] text-aurum-text-muted">{label}</p>
      <p className={`text-base font-bold ${tone || "text-aurum-text"}`}>{value}</p>
    </div>
  );
}

export default function BenarkanStokCard({
  item,
  mode = "benarkan",
  dipilih = false,
  onToggle,
  terbuka = false,
  onToggleDetail,
}: {
  item: BenarkanBase & Partial<BenarkanItem>;
  mode?: "benarkan" | "cek";
  dipilih?: boolean;
  onToggle?: (id: string) => void;
  terbuka?: boolean;
  onToggleDetail?: (id: string) => void;
}) {
  const deficit = item.deficit ?? 0;
  const sisaKurang = item.sisaKurang ?? 0;
  const changes = item.changes ?? [];
  const bisaDipilih = mode === "benarkan" && changes.length > 0;
  const judul = `${item.kode}${item.multiSize ? ` · ${item.size}` : ""}`;

  return (
    <div
      data-testid={`benarkan-card-${item.id}`}
      className={`bg-aurum-surface border-2 ${dipilih ? "border-aurum-accent" : "border-aurum-border"} transition`}
    >
      <div className="flex items-start gap-3 p-3">
        {mode === "benarkan" && (
          <input
            type="checkbox"
            aria-label={`Pilih ${judul}`}
            checked={dipilih}
            disabled={!bisaDipilih}
            onChange={() => onToggle?.(item.id)}
            className="mt-1 w-5 h-5 accent-aurum-accent flex-shrink-0"
          />
        )}
        {item.image ? (
          <img
            src={cldUrl(item.image, { width: 120 })}
            alt=""
            loading="lazy"
            className="w-12 h-16 object-cover flex-shrink-0 border border-aurum-border"
          />
        ) : (
          <div className="w-12 h-16 flex-shrink-0 bg-aurum-bg border border-aurum-border" />
        )}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="font-bold text-aurum-text leading-tight">{judul}</p>
            <p className="text-xs text-aurum-text-muted truncate">
              {item.nama}
              {!item.multiSize ? ` · ${item.size}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Angka label="Stok" value={item.stok} />
            <Angka label="Terjual" value={item.terjual} />
            <Angka label="Dikirim" value={item.dikirim} />
            <Angka label="Produksi" value={item.produksi} />
          </div>
          {mode === "benarkan" ? (
            <div className="space-y-1">
              <p className="text-sm text-aurum-text">
                Seharusnya <strong className="text-aurum-text">{item.target}</strong> · stok
                dikurangi <strong className="text-aurum-warning">{deficit - sisaKurang}</strong>
                {sisaKurang > 0 ? ` dari ${deficit}` : ""}
              </p>
              <AmbilInfo ambil={item.ambil} />
              {sisaKurang > 0 && (
                <p className="text-xs text-aurum-warning">
                  {item.hanyaGudang
                    ? changes.length === 0
                      ? `Stok Gudang kosong, tidak ada yang dikurangi. Selisih ${sisaKurang} pcs ada di stok pasar, cek manual.`
                      : `Stok Gudang tidak cukup. Sisa ${sisaKurang} pcs ada di stok pasar, cek manual.`
                    : `Stok yang ada tidak cukup. Sisa ${sisaKurang} pcs kemungkinan salah di data lain.`}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-aurum-danger">
              {item.retur > 0 ? "Terjual − Retur + Dikirim" : "Terjual + Dikirim"} ({item.sudahLaku}
              ) sudah melebihi Produksi ({item.produksi}) sebanyak {-item.target}. Kemungkinan data
              penjualan atau produksi yang salah, bukan stok. Tidak diubah otomatis.
            </p>
          )}
          {item.adaBelumDibagi && (
            <p className="text-xs text-aurum-warning">⚠ Ada stok yang belum dibagi ke warna.</p>
          )}
          <button
            type="button"
            onClick={() => onToggleDetail?.(item.id)}
            className="text-xs font-semibold underline underline-offset-2 text-aurum-text-muted hover:text-aurum-text"
          >
            {terbuka ? "Tutup rincian" : "Lihat rincian per warna"}
          </button>
        </div>
      </div>

      {terbuka && (
        <div className="border-t border-aurum-border p-3 space-y-2">
          <p className="text-xs text-aurum-text-muted leading-relaxed">
            {item.retur > 0
              ? `Sudah laku (Terjual − Retur + Dikirim) = ${item.terjual} − ${item.retur} + ${item.dikirim} = ${item.sudahLaku}.`
              : `Sudah laku (Terjual + Dikirim) = ${item.terjual} + ${item.dikirim} = ${item.sudahLaku}.`}{" "}
            Produksi {item.produksi}, jadi stok seharusnya {Math.max(item.target, 0)} (tercatat{" "}
            {item.stok}). Selisih biasanya dari data Stok Opname per warna yang salah. Cek dulu
            angka per warna di bawah.
          </p>
          <WarnaDetail warna={item.warna} />
          {mode === "benarkan" && changes.length > 0 && (
            <p className="text-[11px] text-aurum-text-muted/70">
              {item.pakaiPola
                ? "Dipotong rata antar warna mengikuti Buku Potongan: warna yang paling kelebihan dibanding potongan dikurangi terjual dipotong duluan."
                : "Buku Potongan belum lengkap, jadi warna yang stoknya paling banyak dipotong duluan sampai rata."}{" "}
              Gudang dulu, baru lokasi lain. Angka berwarna adalah yang akan diubah.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { ChevronDown } from "lucide-react";
import type { BenarkanBase, BenarkanItem } from "../utils";
import AmbilInfo from "./AmbilInfo";
import WarnaDetail from "./WarnaDetail";

function shortageText(item: BenarkanBase & Partial<BenarkanItem>, sisaKurang: number) {
  if (!item.hanyaGudang)
    return `Stok yang ada tidak cukup. Sisa ${sisaKurang} pcs kemungkinan salah di data lain.`;
  return item.changes?.length
    ? `Stok Gudang tidak cukup. Sisa ${sisaKurang} pcs ada di stok pasar, cek manual.`
    : `Stok Gudang kosong, tidak ada yang dikurangi. Selisih ${sisaKurang} pcs ada di stok pasar, cek manual.`;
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
  const sisaKurang = item.sisaKurang ?? 0;
  const changes = item.changes ?? [];
  const canFix = mode === "benarkan" && changes.length > 0;
  const title = `${item.kode}${item.multiSize ? `, ${item.size}` : ""}`;
  const openDetail = () => onToggleDetail?.(item.id);
  const retur = item.retur > 0 ? ` dikurangi retur ${item.retur}` : "";

  return (
    <div data-testid={`benarkan-card-${item.id}`}>
      <PhotoRow
        photo={item.image}
        title={item.kode}
        note={item.size}
        badge={dipilih ? "✓" : undefined}
        selected={dipilih}
        pressed={canFix ? dipilih : undefined}
        onOpen={canFix ? () => onToggle?.(item.id) : openDetail}
        openLabel={canFix ? `Pilih ${title}` : `Lihat rincian ${title}`}
        aside={canFix ? `${item.stok} → ${item.hasilAkhir}` : item.stok}
        action={
          <button
            type="button"
            aria-expanded={terbuka}
            aria-label={`Rincian ${title}`}
            onClick={openDetail}
            className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised"
          >
            <ChevronDown
              size={20}
              aria-hidden
              className={`transition-transform ${terbuka ? "rotate-180" : ""}`}
            />
          </button>
        }
        footer={
          terbuka && (
            <div className="pt-3 space-y-2">
              <p className="font-body text-sm text-aurum-text-muted">
                Produksi {item.produksi}, sudah laku {item.sudahLaku} (terjual {item.terjual}
                {retur}, dikirim {item.dikirim}). Stok harusnya {Math.max(item.target, 0)}, tercatat{" "}
                {item.stok}.
              </p>
              <WarnaDetail warna={item.warna} />
              {canFix && (
                <p className="font-body text-sm text-aurum-text-muted">
                  {item.pakaiPola
                    ? "Dipotong rata antar warna mengikuti Buku Potongan: warna yang paling kelebihan dibanding potongan dikurangi terjual dipotong duluan."
                    : "Buku Potongan belum lengkap, jadi warna yang stoknya paling banyak dipotong duluan sampai rata."}{" "}
                  Gudang dulu, baru lokasi lain.
                </p>
              )}
            </div>
          )
        }
      >
        {mode === "benarkan" ? (
          <>
            <AmbilInfo ambil={item.ambil} />
            {sisaKurang > 0 && <RowMeta tone="warning">{shortageText(item, sisaKurang)}</RowMeta>}
          </>
        ) : (
          <RowMeta tone="danger">
            Yang laku {item.sudahLaku}, lebih {-item.target} dari produksi {item.produksi}
          </RowMeta>
        )}
        {item.adaBelumDibagi && (
          <RowMeta tone="warning">Ada stok yang belum dibagi ke warna</RowMeta>
        )}
      </PhotoRow>
    </div>
  );
}

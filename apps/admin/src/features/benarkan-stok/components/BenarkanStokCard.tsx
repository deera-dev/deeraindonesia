import { PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { ChevronDown } from "lucide-react";
import {
  type BenarkanBase,
  type BenarkanItem,
  itemTitle,
  producedText,
  shortageText,
} from "../utils";
import AmbilInfo from "./AmbilInfo";
import RincianStok from "./RincianStok";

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
  const title = itemTitle(item);
  const openDetail = () => onToggleDetail?.(item.id);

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
              <RincianStok item={item} canFix={canFix} />
            </div>
          )
        }
      >
        {mode === "benarkan" ? (
          <>
            <AmbilInfo ambil={item.ambil} />
            {sisaKurang > 0 && <RowMeta tone="warning">{shortageText(item)}</RowMeta>}
          </>
        ) : (
          <RowMeta tone="danger">
            Yang laku {item.sudahLaku}, lebih {-item.target} dari {producedText(item)}
          </RowMeta>
        )}
        {item.adaBelumDibagi && (
          <RowMeta tone="warning">Ada stok yang belum dibagi ke warna</RowMeta>
        )}
      </PhotoRow>
    </div>
  );
}

import { useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { MAX_COLLAGE_SIZE, useProductSizes } from "../hooks";

/** The bar under a collage. The size follows the kode until someone types their own. */
export function useCollageInfo(productKode: string | null) {
  const [showInfo, setShowInfo] = useState(true);
  const [kode, setKode] = useState(productKode ?? "");
  const [typedSize, setSize] = useState<string | null>(null);
  const sizeKode = kode.trim() || (productKode ?? "");
  const catalog = useProductSizes(sizeKode);
  const size = typedSize ?? catalog.sizes;
  const automatic = !!sizeKode && typedSize === null;
  const tooLong = size.trim().length > MAX_COLLAGE_SIZE;

  function note(): string | null {
    if (tooLong) return `Ukurannya kepanjangan, maksimal ${MAX_COLLAGE_SIZE} huruf.`;
    if (!automatic) return null;
    if (catalog.loading) return "Ukuran lagi diambil dari data produk.";
    if (catalog.failed) return "Data ukuran gagal diambil. Isi sendiri dulu.";
    if (!catalog.sizes) return `${sizeKode} belum punya data ukuran. Isi sendiri atau kosongin.`;
    return "Diisi dari data produk. Bisa diubah.";
  }

  return {
    showInfo,
    setShowInfo,
    kode,
    setKode,
    size,
    setSize,
    tooLong,
    note: note(),
    ready: !showInfo || !(tooLong || (automatic && catalog.loading)),
  };
}

export function CollageInfoFields({ info }: { info: ReturnType<typeof useCollageInfo> }) {
  return (
    <>
      <label className="mb-3 flex items-center gap-2 text-sm text-aurum-text">
        <input
          type="checkbox"
          checked={info.showInfo}
          onChange={(e) => info.setShowInfo(e.target.checked)}
        />
        Tampilkan kode dan ukuran di bawah kolase
      </label>
      {info.showInfo && (
        <div className="mb-3 flex max-w-md flex-wrap gap-3">
          <div className="min-w-[10rem] flex-1">
            <Label htmlFor="collage-kode">Kode</Label>
            <Input
              id="collage-kode"
              maxLength={30}
              value={info.kode}
              onChange={(e) => info.setKode(e.target.value)}
            />
          </div>
          <div className="min-w-[10rem] flex-1">
            <Label htmlFor="collage-size">Ukuran</Label>
            <Input
              id="collage-size"
              maxLength={MAX_COLLAGE_SIZE}
              placeholder="Contoh: Gamis / Gamis Jumbo"
              aria-describedby="collage-size-note"
              value={info.size}
              onChange={(e) => info.setSize(e.target.value)}
            />
            <p
              id="collage-size-note"
              className={cn(
                "mt-1 text-xs",
                info.tooLong ? "text-aurum-danger" : "text-aurum-text-muted",
              )}
            >
              {info.note}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

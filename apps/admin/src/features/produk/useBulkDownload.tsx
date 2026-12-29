import type { Product } from "@deera/shared/features/products/schema";
import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { useRef, useState } from "react";
import type { KolaseByKode } from "./api";
import ProductCodeCard from "./components/ProductCodeCard";
import { fetchKolaseFile } from "./utils";

type DownloadProduct = Pick<Product, "kode" | "image" | "variants">;

function firstUkuranBerharga(product: DownloadProduct): string | null {
  const variants = (product.variants ?? []).filter((v) => v.harga > 0);
  return variants[0]?.size ?? null;
}

function waitForCardImages(el: HTMLElement | null): Promise<void[]> {
  const imgs = el ? el.querySelectorAll("img") : [];
  return Promise.all(
    Array.from(imgs).map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }),
  );
}

function waitFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Puts one picture per product in a single zip. `stage` must be rendered by the page. */
export function useBulkDownload(kolaseByKode: KolaseByKode, onDone: () => void) {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [exportProduct, setExportProduct] = useState<DownloadProduct | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  async function download(list: DownloadProduct[]) {
    if (list.length === 0 || exporting) return;
    setExporting(true);
    setProgress({ current: 0, total: list.length });
    try {
      const [{ toPng }, { default: JSZip }] = await Promise.all([
        import("html-to-image"),
        import("jszip"),
      ]);
      const zip = new JSZip();
      for (const [i, p] of list.entries()) {
        setProgress({ current: i + 1, total: list.length });
        if (kolaseByKode[p.kode]) {
          setExportProduct(null);
          const file = await fetchKolaseFile(p.kode, kolaseByKode[p.kode]);
          if (file) {
            zip.file(file.fileName, file.blob);
            continue;
          }
        }
        setExportProduct(p);
        await waitFrame();
        await waitForCardImages(cardRef.current);
        const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
        const size = firstUkuranBerharga(p);
        const sizePart = size ? `-${size.replace(/\s+/g, "")}` : "";
        zip.file(`${p.kode}${sizePart}.png`, dataUrl.split(",")[1] ?? "", { base64: true });
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `simpan-gambar-${localDateStr()}.zip`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success(`${list.length} gambar berhasil diunduh.`);
      onDone();
    } catch {
      toast.error("Gagal mengunduh gambar. Coba lagi.");
    } finally {
      setExporting(false);
      setExportProduct(null);
    }
  }

  const stage = exportProduct && (
    <div style={{ position: "fixed", top: 0, left: -9999, pointerEvents: "none" }}>
      <ProductCodeCard
        ref={cardRef}
        product={exportProduct}
        size={firstUkuranBerharga(exportProduct)}
      />
    </div>
  );

  return { download, exporting, progress, exportKode: exportProduct?.kode ?? null, stage };
}

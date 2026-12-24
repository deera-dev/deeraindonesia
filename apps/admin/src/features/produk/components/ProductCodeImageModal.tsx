import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useRef, useState } from "react";
import { useKolaseByKode } from "../hooks";
import { fetchKolaseFile } from "../utils";
import ProductCodeCard, { CARD_HEIGHT, CARD_WIDTH } from "./ProductCodeCard";

const PREVIEW_SCALE = 0.4;

export interface ProductCodeImageModalProps {
  product: Pick<Product, "kode" | "image" | "variants">;
  onClose: () => void;
}

export default function ProductCodeImageModal({ product, onClose }: ProductCodeImageModalProps) {
  useBackButtonClose(true, onClose);
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const variants = (product.variants ?? []).filter((v) => v.harga > 0);
  const [selectedSize, setSelectedSize] = useState<string | null>(variants[0]?.size ?? null);
  const [error, setError] = useState("");
  const { kolaseByKode } = useKolaseByKode();
  const kolase = kolaseByKode[product.kode];

  async function downloadKolase() {
    const file = await fetchKolaseFile(product.kode, kolase);
    if (!file) {
      setError("Foto kolase gagal diunduh, coba lagi.");
      return;
    }
    const url = URL.createObjectURL(file.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleDownload() {
    setBusy(true);
    setError("");
    try {
      if (kolase) {
        await downloadKolase();
        return;
      }
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const a = document.createElement("a");
      a.href = dataUrl;
      const sizePart = selectedSize ? `-${selectedSize.replace(/\s+/g, "")}` : "";
      a.download = `${product.kode}${sizePart}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex md:items-center md:justify-center bg-black/70 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-sm md:max-h-[90vh] flex flex-col md:border-2 border-aurum-border shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-aurum-border flex-shrink-0">
          <h3 className="font-display text-lg text-aurum-text">Simpan Gambar</h3>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {!kolase && variants.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap px-4 py-3 border-b border-aurum-border flex-shrink-0">
            {variants.map((v) => (
              <button
                key={v.size}
                type="button"
                onClick={() => setSelectedSize(v.size)}
                className={`px-3 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase transition border ${
                  selectedSize === v.size
                    ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
                    : "border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-accent"
                }`}
              >
                {v.size}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {kolase ? (
            <div className="flex flex-col items-center gap-2">
              <img
                src={kolase.thumb}
                alt={`Kolase ${product.kode}`}
                className="max-w-full max-h-[60vh] object-contain"
              />
              <p className="text-xs text-aurum-text-muted font-body">Foto kolase dari Studio</p>
            </div>
          ) : (
            <div className="flex justify-center">
              <div
                style={{
                  width: CARD_WIDTH * PREVIEW_SCALE,
                  height: CARD_HEIGHT * PREVIEW_SCALE,
                }}
              >
                <div style={{ transform: `scale(${PREVIEW_SCALE})`, transformOrigin: "top left" }}>
                  <ProductCodeCard ref={cardRef} product={product} size={selectedSize} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-3 space-y-2">
          {error && <p className="text-xs text-aurum-danger font-body">{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={handleDownload}
            className="w-full py-3 text-sm font-body tracking-[0.12em] uppercase bg-aurum-accent text-aurum-on-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {busy ? "Memproses..." : "Unduh Gambar"}
          </button>
        </div>
      </div>
    </div>
  );
}

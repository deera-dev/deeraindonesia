import { Button, Modal, OneLineChips } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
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
    <Modal
      open
      compact
      closeOnBack
      title="Unduh gambar"
      subtitle={product.kode}
      onClose={onClose}
      footer={
        <Button className="flex-1" loading={busy} onClick={handleDownload}>
          {busy ? "Memproses..." : "Unduh"}
        </Button>
      }
    >
      {!kolase && variants.length > 1 && (
        <div className="pb-3">
          <OneLineChips
            mode="pressed"
            label="Ukuran"
            value={selectedSize}
            onChange={setSelectedSize}
            items={variants.map((v) => ({ value: v.size, label: v.size }))}
          />
        </div>
      )}
      {kolase ? (
        <div className="flex flex-col items-center gap-2">
          <img
            src={kolase.thumb}
            alt={`Kolase ${product.kode}`}
            className="max-w-full max-h-[60vh] object-contain rounded-[18px]"
          />
          <p className="font-body text-sm text-aurum-text-muted">Foto kolase dari Studio</p>
        </div>
      ) : (
        <div className="flex justify-center">
          <div style={{ width: CARD_WIDTH * PREVIEW_SCALE, height: CARD_HEIGHT * PREVIEW_SCALE }}>
            <div style={{ transform: `scale(${PREVIEW_SCALE})`, transformOrigin: "top left" }}>
              <ProductCodeCard ref={cardRef} product={product} size={selectedSize} />
            </div>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="pt-3 font-body text-base text-aurum-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}

import { Button, Modal } from "@deera/shared/components/aurum";
import { waitForImages } from "@deera/shared/components/DocSheet";
import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import type { Product } from "@deera/shared/features/products/schema";
import { useRef, useState } from "react";
import type { HppTemplate } from "../schema";
import HPPShareCard from "./HPPShareCard";

export default function HPPShareModal({
  tpl,
  produk,
  onClose,
}: {
  tpl: HppTemplate;
  produk?: Product | null;
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  async function downloadImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      await waitForImages(cardRef.current);
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `hpp-${tpl.kode_produk}.png`;
      a.click();
    } finally {
      setGenerating(false);
    }
  }

  async function shareImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      await waitForImages(cardRef.current);
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `hpp-${tpl.kode_produk}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `HPP ${tpl.kode_produk}` });
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = file.name;
        a.click();
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") throw err;
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Modal
      open
      compact
      closeOnBack
      title="Bagikan HPP"
      subtitle={tpl.kode_produk}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" disabled={generating} onClick={() => void downloadImage()}>
            Unduh
          </Button>
          <Button className="flex-1" loading={generating} onClick={() => void shareImage()}>
            Bagikan Gambar
          </Button>
        </>
      }
    >
      <div className="mx-auto max-w-[320px]">
        <ScaleToFitPreview contentWidth={320}>
          <HPPShareCard ref={cardRef} tpl={tpl} produk={produk} />
        </ScaleToFitPreview>
      </div>
    </Modal>
  );
}

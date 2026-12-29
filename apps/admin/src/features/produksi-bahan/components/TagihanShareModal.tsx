import { Button, ChoiceChips, Fold, Modal, OverflowMenu } from "@deera/shared/components/aurum";
import { useMemo, useRef, useState } from "react";
import type { TagihanGroup } from "../schema";
import { fmtBulan, fmtRp, generateTagihanWA } from "../utils";
import TagihanShareCard from "./TagihanShareCard";

export default function TagihanShareModal({
  groups,
  onClose,
}: {
  groups: TagihanGroup[];
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedBulan, setSelectedBulan] = useState(
    () => new Set<string>(groups.map((g) => g.bulan)),
  );

  const filteredGroups = useMemo(
    () => groups.filter((g) => selectedBulan.has(g.bulan)),
    [groups, selectedBulan],
  );
  const waText = generateTagihanWA(filteredGroups).replace(/\\n/g, "\n");
  const nothingSelected = filteredGroups.length === 0;

  function toggleBulan(bulan: string) {
    setSelectedBulan((prev) => {
      const next = new Set(prev);
      if (next.has(bulan)) next.delete(bulan);
      else next.add(bulan);
      return next;
    });
  }

  function copyText() {
    navigator.clipboard.writeText(waText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function shareText() {
    window.open("https://wa.me/?text=" + encodeURIComponent(waText), "_blank");
  }

  async function downloadImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "tagihan-bahan.png";
      a.click();
    } finally {
      setGenerating(false);
    }
  }

  async function shareImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "tagihan-bahan.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Tagihan Bahan Baku — Deera" });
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
      title="Bagikan tagihan"
      onClose={onClose}
      footer={
        <>
          <Button
            className="flex-1"
            loading={generating}
            disabled={nothingSelected}
            onClick={() => void shareImage()}
          >
            Bagikan Gambar
          </Button>
          {!nothingSelected && (
            <OverflowMenu
              label="Cara bagikan lain"
              items={[
                { key: "text", label: "Bagikan teks ke WhatsApp", onClick: shareText },
                { key: "copy", label: "Salin teks", onClick: copyText },
                { key: "save", label: "Unduh gambar", onClick: () => void downloadImage() },
              ]}
            />
          )}
        </>
      }
    >
      <div className="space-y-4">
        <ChoiceChips
          label="Bulan jatuh tempo"
          options={groups.map((g) => ({
            value: g.bulan,
            label: `${fmtBulan(`${g.bulan}-01`)}, ${fmtRp(g.total)}`,
          }))}
          value={[...selectedBulan]}
          onToggle={toggleBulan}
        />
        {copied && (
          <p role="status" className="font-body text-sm font-bold text-aurum-success">
            Teksnya udah disalin.
          </p>
        )}
        {nothingSelected ? (
          <p className="py-8 text-center font-body text-sm text-aurum-text-muted">
            Pilih minimal satu bulan.
          </p>
        ) : (
          <>
            <div className="flex justify-center overflow-x-auto">
              <TagihanShareCard ref={cardRef} groups={filteredGroups} />
            </div>
            <Fold title="Isi teks WhatsApp">
              <pre className="font-body text-sm whitespace-pre-wrap">{waText}</pre>
            </Fold>
          </>
        )}
      </div>
    </Modal>
  );
}

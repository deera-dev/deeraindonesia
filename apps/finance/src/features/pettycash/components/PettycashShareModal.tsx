import { Button, Modal } from "@deera/shared/components/aurum";
import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import { useRef, useState } from "react";
import type { Pettycash } from "../schema";
import PettycashShareCard from "./PettycashShareCard";

function defaultRange() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(yyyy, now.getMonth() + 1, 0).getDate();
  return {
    from: `${yyyy}-${mm}-01`,
    to: `${yyyy}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

interface PettycashShareModalProps {
  rows: Pettycash[];
  saldo: number;
  onClose: () => void;
}

export default function PettycashShareModal({ rows, saldo, onClose }: PettycashShareModalProps) {
  const def = defaultRange();
  const [fromDate, setFromDate] = useState(def.from);
  const [toDate, setToDate] = useState(def.to);
  const cardRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);

  const filtered = rows.filter((r) => {
    if (!r.tanggal) return false;
    return r.tanggal >= fromDate && r.tanggal <= toDate;
  });

  async function downloadImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current as HTMLDivElement, { pixelRatio: 3 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `pettycash-${fromDate}-${toDate}.png`;
      a.click();
    } finally {
      setGenerating(false);
    }
  }

  async function shareImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current as HTMLDivElement, { pixelRatio: 3 });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `pettycash-${fromDate}-${toDate}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Laporan Petty Cash" });
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = file.name;
        a.click();
      }
    } catch (err) {
      if ((err as Error | null)?.name !== "AbortError") throw err;
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Modal
      open
      title="Bagikan Petty Cash"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={downloadImage} loading={generating}>
            {generating ? "Memproses..." : "Unduh Gambar"}
          </Button>
          <Button className="flex-1" onClick={shareImage} disabled={generating}>
            Bagikan
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <label className="font-body text-[10px] uppercase tracking-[0.15em] text-aurum-text-muted shrink-0">
          Dari
        </label>
        <input
          type="date"
          value={fromDate}
          max={toDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="bg-aurum-surface border border-aurum-border text-aurum-text px-2 py-1.5 font-body text-xs outline-none focus:border-aurum-accent transition flex-1 min-w-0"
        />
        <label className="font-body text-[10px] uppercase tracking-[0.15em] text-aurum-text-muted shrink-0">
          s/d
        </label>
        <input
          type="date"
          value={toDate}
          min={fromDate}
          onChange={(e) => setToDate(e.target.value)}
          className="bg-aurum-surface border border-aurum-border text-aurum-text px-2 py-1.5 font-body text-xs outline-none focus:border-aurum-accent transition flex-1 min-w-0"
        />
      </div>

      <p className="font-body text-[10px] text-aurum-text-muted mb-4">
        {filtered.length} transaksi ditemukan
      </p>

      <div className="mb-4">
        <ScaleToFitPreview contentWidth={320}>
          <PettycashShareCard
            ref={cardRef}
            rows={filtered}
            fromDate={fromDate}
            toDate={toDate}
            saldo={saldo}
          />
        </ScaleToFitPreview>
      </div>
    </Modal>
  );
}

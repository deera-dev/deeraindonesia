import { Button } from "@deera/shared/components/aurum";
import { waitForImages } from "@deera/shared/components/DocSheet";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { toPng } from "html-to-image";
import { Download } from "lucide-react";
import { useRef, useState } from "react";
import type { KeuanganSale } from "../schema";
import { buildDailyData, buildShareText, buildWeeklyData, summarize, weekStats } from "../utils";
import KeuanganShareSheet from "./KeuanganShareSheet";

export default function KeuanganExport({ sales }: { sales: KeuanganSale[] }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [sheetOn, setSheetOn] = useState(false);

  async function captureSheet(pixelRatio: number) {
    setSheetOn(true);
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await waitForImages(sheetRef.current);
      if (!sheetRef.current) throw new Error("Lembar laporan belum siap");
      return await toPng(sheetRef.current, { quality: 1, pixelRatio, backgroundColor: "#ffffff" });
    } finally {
      setSheetOn(false);
    }
  }

  const summary = summarize(sales);
  const { transaksi } = summary;
  const weeks = buildWeeklyData(sales);

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await captureSheet(2.5);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `laporan-keuangan-${localDateStr()}.png`;
      a.click();
    } catch (err) {
      console.warn("Download failed:", err);
    }
    setDownloading(false);
  }

  async function handleShare() {
    if (sharing) return;
    setSharing(true);
    try {
      const text = buildShareText(summary, weeks);
      if (navigator.canShare) {
        try {
          const dataUrl = await captureSheet(2);
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], "laporan-keuangan.png", { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: "Laporan Keuangan Deera", text });
            setSharing(false);
            return;
          }
        } catch {}
      }
      if (navigator.share) {
        await navigator.share({ title: "Laporan Keuangan Deera", text });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      }
    } catch (err) {
      if ((err as { name?: string } | null)?.name !== "AbortError")
        console.warn("Share failed:", err);
    }
    setSharing(false);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="w-11 px-0"
        aria-label="Simpan PNG"
        title="Simpan PNG"
        onClick={handleDownload}
        loading={downloading}
        disabled={transaksi === 0}
      >
        {!downloading && <Download className="w-5 h-5" aria-hidden="true" />}
      </Button>
      <Button size="sm" onClick={handleShare} loading={sharing} disabled={transaksi === 0}>
        Bagikan
      </Button>

      {sheetOn && (
        <div
          aria-hidden="true"
          style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}
        >
          <KeuanganShareSheet
            ref={sheetRef}
            summary={summary}
            days={buildDailyData(sales)}
            weeks={weeks}
            {...weekStats(weeks)}
          />
        </div>
      )}
    </>
  );
}

import { Button, StickyActions } from "@deera/shared/components/aurum";
import { waitForImages } from "@deera/shared/components/DocSheet";
import { getTodayInfo } from "@deera/shared/lib/marketDay";
import { toPng } from "html-to-image";
import { useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { localDateStr } from "../../../shared/lib/localDate";
import { longDate, pasarShareText, pasarSummary, saleDay } from "../utils";
import LaporanPasarShareSheet from "./LaporanPasarShareSheet";
import PasarFigures from "./PasarFigures";
import PasarHistory from "./PasarHistory";

export default function LaporanPasar({ sales }: { sales: LocalSale[] }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [sheetOn, setSheetOn] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);

  const { loc, label: locLabel } = getTodayInfo();
  const isMarketDay = loc !== "gudang";
  const today = localDateStr();
  const dateLabel = longDate(new Date());
  const summary = pasarSummary(
    sales.filter((s) => saleDay(s) === today),
    loc,
  );
  const nothingToShare = summary.transaksi + summary.returCount === 0;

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

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await captureSheet(2.5);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `laporan-pasar-${loc}-${today}.png`;
      a.click();
    } catch (err) {
      console.warn("Download failed:", err);
    }
    setDownloading(false);
  }

  async function handleShare() {
    if (sharing) return;
    setSharing(true);
    const text = pasarShareText(locLabel, dateLabel, summary);
    try {
      if (navigator.canShare) {
        try {
          const dataUrl = await captureSheet(2);
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const file = new File([blob], `laporan-pasar-${loc}.png`, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `Laporan Pasar ${locLabel}`, text });
            setSharing(false);
            return;
          }
        } catch {}
      }
      if (navigator.share) {
        await navigator.share({ title: `Laporan Pasar ${locLabel}`, text });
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
      <div className="px-4 pb-4 font-body">
        {isMarketDay ? (
          <>
            <div className="py-2">
              <h2 className="text-lg font-extrabold text-aurum-text">Pasar {locLabel}</h2>
              <p className="text-sm font-semibold text-aurum-text-muted">{dateLabel}</p>
            </div>
            {summary.transaksi === 0 ? (
              <p className="py-8 text-center text-base text-aurum-text-muted">
                Belum ada transaksi di {locLabel} hari ini
              </p>
            ) : (
              <PasarFigures summary={summary} split />
            )}
          </>
        ) : (
          <div className="py-3">
            <h2 className="text-base font-extrabold text-aurum-text">Hari ini bukan hari pasar</h2>
            <p className="text-sm font-semibold text-aurum-text-muted">
              Senin dan Kamis di Cideng, Jumat di Tegalgubug
            </p>
          </div>
        )}
        <PasarHistory today={today} />
      </div>

      {isMarketDay && (
        <StickyActions className="!bottom-0">
          <Button
            variant="outline"
            onClick={handleDownload}
            loading={downloading}
            disabled={nothingToShare}
          >
            Simpan PNG
          </Button>
          <Button
            variant="highlight"
            onClick={handleShare}
            loading={sharing}
            disabled={nothingToShare}
          >
            Bagikan
          </Button>
        </StickyActions>
      )}

      {sheetOn && (
        <div
          aria-hidden="true"
          style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}
        >
          <LaporanPasarShareSheet ref={sheetRef} data={{ locLabel, dateLabel, ...summary }} />
        </div>
      )}
    </>
  );
}

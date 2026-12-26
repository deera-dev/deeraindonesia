import { EmptyState } from "@deera/shared/components/aurum";
import { waitForImages } from "@deera/shared/components/DocSheet";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { formatHarga } from "@deera/shared/lib/constants";
import { toPng } from "html-to-image";
import { Download, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import type { KeuanganSale } from "../schema";
import { buildDailyData, buildShareText, buildWeeklyData, fmtSigned, summarize } from "../utils";
import KeuanganShareSheet from "./KeuanganShareSheet";
import KeuCard from "./KeuCard";

const actionCls =
  "flex-1 flex items-center justify-center gap-2 py-2.5 border-2 border-aurum-border text-sm font-semibold text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent disabled:opacity-40 disabled:pointer-events-none transition uppercase tracking-[0.08em]";

export default function KeuanganReport({ sales }: { sales: KeuanganSale[] }) {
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
  const { omset, modal, keuntungan, totalDiskon, totalRetur, marginPct, transaksi, returCount } =
    summary;
  const days = buildDailyData(sales);
  const weeks = buildWeeklyData(sales);
  const showWeekly = weeks.length >= 2;
  const rataMingguan =
    weeks.length > 0 ? Math.round(weeks.reduce((s, w) => s + w.omset, 0) / weeks.length) : 0;
  const bestWeek = weeks.length > 0 ? weeks.reduce((a, b) => (b.omset > a.omset ? b : a)) : null;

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
    <div className="p-4 space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading || transaksi === 0}
          className={actionCls}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          {downloading ? "Menyimpan..." : "Simpan PNG"}
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={sharing || transaksi === 0}
          className={actionCls}
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          {sharing ? "Berbagi..." : "Bagikan"}
        </button>
      </div>

      {sheetOn && (
        <div
          aria-hidden="true"
          style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}
        >
          <KeuanganShareSheet
            ref={sheetRef}
            summary={summary}
            days={days}
            weeks={weeks}
            rataMingguan={rataMingguan}
            bestWeek={bestWeek}
          />
        </div>
      )}

      <div className="space-y-4 bg-white p-1 rounded">
        <div className="grid grid-cols-2 gap-3">
          <KeuCard
            label="Omset"
            value={`Rp ${formatHarga(omset)}`}
            sub={`${transaksi} transaksi`}
            color="gold"
          />
          <KeuCard
            label="Keuntungan"
            value={keuntungan > 0 ? `Rp ${formatHarga(keuntungan)}` : "—"}
            sub={`Margin ${marginPct}%`}
            color="green"
          />
          <KeuCard
            label="Modal (HPP)"
            value={modal > 0 ? `Rp ${formatHarga(modal)}` : "—"}
            sub="total biaya produk"
            color="neutral"
          />
          <KeuCard
            label="Total Diskon"
            value={totalDiskon > 0 ? `Rp ${formatHarga(totalDiskon)}` : "—"}
            sub="dari semua transaksi"
            color="neutral"
          />
        </div>

        {totalRetur > 0 && (
          <div className="bg-orange-50 border-2 border-orange-200 px-4 py-3">
            <p className="text-sm text-orange-800 font-semibold">
              ↩ Total Retur: Rp {formatHarga(totalRetur)} ({returCount} transaksi)
            </p>
          </div>
        )}

        {showWeekly && (
          <div className="bg-aurum-surface border-2 border-aurum-accent/40">
            <div className="px-4 py-3 border-b border-aurum-border bg-aurum-accent-soft">
              <p className="text-sm text-aurum-accent uppercase tracking-[0.1em] font-semibold">
                Ringkasan Mingguan
              </p>
            </div>
            <div className="grid grid-cols-2 divide-x divide-aurum-border border-b border-aurum-border">
              <div className="px-4 py-3 text-center">
                <p className="text-xs text-aurum-text-muted uppercase tracking-wider mb-1">
                  Rata-rata/Minggu
                </p>
                <p className="font-body text-lg text-aurum-accent">{fmtSigned(rataMingguan)}</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="text-xs text-aurum-text-muted uppercase tracking-wider mb-1">
                  Minggu Terbaik
                </p>
                <p
                  className={`font-body text-lg ${
                    bestWeek && bestWeek.omset < 0 ? "text-aurum-danger" : "text-aurum-success"
                  }`}
                >
                  {bestWeek ? fmtSigned(bestWeek.omset) : "—"}
                </p>
              </div>
            </div>
            <div className="divide-y divide-aurum-border">
              {weeks.map((w) => {
                const omsetNeg = w.omset < 0;
                const untungNeg = w.keuntungan < 0;
                return (
                  <div key={w.key} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-aurum-text">{w.label}</p>
                      <p className="text-xs text-aurum-text-muted">{w.count} transaksi</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-base font-bold font-body ${
                          omsetNeg ? "text-aurum-danger" : "text-aurum-accent"
                        }`}
                      >
                        {fmtSigned(w.omset)}
                      </p>
                      {w.keuntungan !== 0 && (
                        <p
                          className={`text-xs ${untungNeg ? "text-aurum-danger" : "text-aurum-success"}`}
                        >
                          {untungNeg ? "" : "+"}
                          {fmtSigned(w.keuntungan)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {days.length > 0 && (
          <div className="bg-aurum-surface border-2 border-aurum-border">
            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="text-sm text-aurum-text-muted uppercase tracking-[0.1em] font-semibold">
                Omset per Hari
              </p>
            </div>
            <div className="divide-y divide-aurum-border">
              {days.map(([date, data]) => {
                const label = new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                });
                const omsetNeg = data.omset < 0;
                const untungNeg = data.keuntungan < 0;
                return (
                  <div key={date} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-base font-semibold text-aurum-text">{label}</p>
                      <p className="text-sm text-aurum-text-muted">{data.count} transaksi</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-lg font-bold font-body ${
                          omsetNeg ? "text-aurum-danger" : "text-aurum-accent"
                        }`}
                      >
                        {fmtSigned(data.omset)}
                      </p>
                      {data.keuntungan !== 0 && (
                        <p
                          className={`text-sm font-medium ${
                            untungNeg ? "text-aurum-danger" : "text-aurum-success"
                          }`}
                        >
                          {untungNeg ? "" : "+"}
                          {fmtSigned(data.keuntungan)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {days.length === 0 && (
        <EmptyState message="Belum ada penjualan di periode ini. Coba pilih periode lain." />
      )}
    </div>
  );
}

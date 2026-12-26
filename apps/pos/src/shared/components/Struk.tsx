import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { toPng } from "html-to-image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { defaultPaperWidthFor, paperWidthsFor, useTsplPrinter } from "../hooks/useTsplPrinter";
import { type PrinterSettings, readPrinterSettings } from "../lib/printerSettings";
import PrinterSettingsModal from "./PrinterSettingsModal";
import StrukContent, { type StrukSale } from "./StrukContent";

const STAGE_LABEL: Record<string, string> = {
  capture: "Menyiapkan gambar…",
  raster: "Mengolah gambar…",
  connect: "Menghubungkan printer…",
  send: "Mengirim ke printer…",
};
const PREVIEW_PX_PER_DOT = 384 / 623;

function modalWidthPx(dots: number) {
  return Math.round(dots * PREVIEW_PX_PER_DOT);
}

export default function Struk({
  sale,
  onClose,
  autoPrint = false,
}: {
  sale: StrukSale | null;
  onClose: () => void;
  autoPrint?: boolean;
}) {
  useBackButtonClose(!!sale, onClose);
  const autoPrintStarted = useRef(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [btMsg, setBtMsg] = useState("");
  const [settings, setSettings] = useState<PrinterSettings>(readPrinterSettings);
  const [showSettings, setShowSettings] = useState(false);
  const { protocol, labelType, paperWidth, imgAlgo, cropColumns } = settings;

  const paperWidths = paperWidthsFor(protocol);
  const dots = paperWidths[paperWidth]?.dots ?? paperWidths[defaultPaperWidthFor(protocol)]!.dots;

  const {
    printImageBle,
    busy: btBusy,
    progress: btProgress,
    error: btError,
    clearError,
  } = useTsplPrinter();
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    if (!autoPrint || !sale || autoPrintStarted.current) return;
    autoPrintStarted.current = true;
    handleBtPrint().then((ok) => {
      if (!ok) return;
      toast.success("Struk dicetak.");
      onClose();
    });
  });

  if (!sale) return null;
  const isRetur = sale.type === "retur";
  const isTukarTambah = sale.type === "tukar_tambah";

  async function captureImage(pixelRatio = 3) {
    if (!contentRef.current) return null;
    return toPng(contentRef.current, { quality: 1, pixelRatio, backgroundColor: "#ffffff" });
  }

  function printPixelRatio() {
    const w = contentRef.current?.offsetWidth;
    if (!w) return 2;
    return Math.min(3, Math.max(1, dots / w));
  }

  async function handleDownload() {
    setBusy(true);
    try {
      const dataUrl = await captureImage();
      const a = document.createElement("a");
      a.href = dataUrl as string;
      a.download = `struk-deera-${sale!.date ?? "today"}.png`;
      a.click();
    } catch (err) {
      toast.error(friendlyError("mengunduh gambar struk", err));
    }
    setBusy(false);
  }

  async function handleShare() {
    setBusy(true);
    try {
      const dataUrl = await captureImage();
      const blob = await fetch(dataUrl as string).then((r) => r.blob());
      const fname = `struk-deera-${sale!.date ?? "today"}.png`;
      const file = new File([blob], fname, { type: "image/png" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Struk Deera Indonesia" });
        return;
      }
      const a = document.createElement("a");
      a.href = dataUrl as string;
      a.download = fname;
      a.click();
      setTimeout(() => window.open("https://web.whatsapp.com", "_blank"), 400);
    } catch (err) {
      if ((err as Error).name !== "AbortError") toast.error(friendlyError("mengirim struk", err));
    } finally {
      setBusy(false);
    }
  }

  async function handleBtPrint(): Promise<boolean> {
    clearError();
    setBtMsg("");
    let dataUrl;
    setCapturing(true);
    try {
      dataUrl = await captureImage(printPixelRatio());
    } catch (err) {
      setBtMsg("");
      toast.error(friendlyError("menyiapkan gambar struk", err));
      return false;
    } finally {
      setCapturing(false);
    }
    const ok = await printImageBle(dataUrl as string, {
      labelType,
      paperWidthMm: paperWidth,
      algorithm: imgAlgo,
      protocol,
      ...(protocol === "escpos" ? { cropColumns } : {}),
    });
    if (ok) setBtMsg("Struk terkirim ke printer.");
    return !!ok;
  }

  return (
    <>
      <style>{`
        @media print {
          body > * { display: none !important; }
          #struk-overlay { display: block !important; }
          #struk-overlay > * { display: block !important; }
          #struk-actions { display: none !important; }
          #struk-wrapper {
            height: auto !important;
            max-height: none !important;
            position: static !important;
            border: none !important;
            box-shadow: none !important;
            width: ${paperWidth}mm !important;
            max-width: ${paperWidth}mm !important;
          }
        }
      `}</style>

      <div
        id="struk-overlay"
        className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-black/70 backdrop-blur-sm"
      >
        <div className="absolute inset-0" onClick={onClose} />

        <div
          id="struk-wrapper"
          style={{ "--paper-w": `${modalWidthPx(dots)}px` } as CSSProperties}
          className="relative bg-aurum-surface mx-auto w-full h-[100dvh] md:w-[var(--paper-w)] md:max-w-[92vw] md:h-auto md:max-h-[90dvh] md:border-2 border-aurum-border shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="flex-shrink-0 bg-aurum-surface border-b border-aurum-border px-4 py-2 flex items-center justify-between">
            <h2 className="font-display text-xl text-aurum-text">
              {isTukarTambah ? "Struk Tukar Tambah" : isRetur ? "Struk Retur" : "Struk"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text text-xl"
            >
              ✕
            </button>
          </div>

          <div className="overflow-y-auto flex-1 relative">
            {(capturing || btBusy) && (
              <div
                data-testid="print-overlay"
                className="absolute inset-0 z-10 bg-black/55 flex flex-col items-center justify-center gap-3 text-white"
              >
                <span className="text-5xl font-bold tabular-nums">
                  {btProgress?.stage === "send" ? `${btProgress.pct}%` : "…"}
                </span>
                <span className="text-sm tracking-wide">
                  {STAGE_LABEL[capturing ? "capture" : (btProgress?.stage ?? "connect")]}
                </span>
                {btProgress?.stage === "send" && (
                  <div className="w-2/3 h-1.5 bg-white/25">
                    <div
                      className="h-full bg-aurum-accent"
                      style={{ width: `${btProgress.pct}%` }}
                    />
                  </div>
                )}
              </div>
            )}
            <div className="bg-black min-h-full flex justify-center">
              <div
                id="struk-paper"
                data-testid="struk-paper"
                style={{ width: modalWidthPx(dots), maxWidth: "100%" }}
                className="bg-white"
              >
                <div ref={contentRef}>
                  <StrukContent sale={sale} />
                </div>
              </div>
            </div>
          </div>

          {(btError || btMsg) && (
            <div
              className={`flex-shrink-0 px-4 py-2 text-xs text-center leading-relaxed ${
                btError
                  ? "bg-aurum-danger-soft text-aurum-danger border-t border-aurum-danger/40"
                  : "bg-aurum-success-soft text-aurum-success border-t border-aurum-success/40"
              }`}
            >
              {btError || btMsg}
            </div>
          )}

          <div
            id="struk-actions"
            className="flex-shrink-0 border-t border-aurum-border p-3 space-y-2"
          >
            <div className="grid grid-cols-3 gap-2">
              <Button onClick={handleBtPrint} disabled={busy} loading={btBusy || capturing}>
                Print
              </Button>
              <Button variant="outline" onClick={handleDownload} loading={busy}>
                Unduh Gambar
              </Button>
              <Button variant="outline" onClick={handleShare} disabled={busy}>
                Kirim
              </Button>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="w-full min-h-[36px] text-sm text-aurum-text-muted hover:text-aurum-accent"
            >
              Pengaturan printer
            </button>
          </div>
        </div>
      </div>
      {showSettings && (
        <PrinterSettingsModal
          open
          onClose={(saved) => {
            if (saved) setSettings(saved);
            setShowSettings(false);
          }}
        />
      )}
    </>
  );
}

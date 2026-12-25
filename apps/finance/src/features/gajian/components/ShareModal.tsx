import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import { Image, MessageSquareText } from "lucide-react";
import { useRef, useState } from "react";
import { usePerKaryawanRincian } from "../hooks";
import type { GajianMinggu, GajianTotals, KasbonDeduction, NumLike, TambahanItem } from "../schema";
import {
  attachGasAtkToPerKaryawan,
  BELI_GAS_LABEL,
  findTambahanByLabel,
  generateWAText,
  PERSIAPAN_ATK_LABEL,
} from "../utils";
import GajianShareCard from "./GajianShareCard";

interface ShareProps {
  gajian: GajianMinggu;
  totals: GajianTotals | null | undefined;
  tambahan: TambahanItem[] | null | undefined;
  pettycash: NumLike;
  kasbonDeds: KasbonDeduction[] | null | undefined;
  totalRequest: number;
}

interface ShareModalProps extends ShareProps {
  gajianId: string;
  onClose: () => void;
}

export default function ShareModal({
  gajian,
  totals,
  gajianId,
  tambahan,
  pettycash,
  kasbonDeds,
  totalRequest,
  onClose,
}: ShareModalProps) {
  const { perKaryawan: rawPerKaryawan } = usePerKaryawanRincian(gajianId);
  const cardRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"teks" | "gambar">("teks");
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const isFinal = gajian.status === "final";
  const tambsSrc = (isFinal ? gajian.tambahan : tambahan) ?? [];
  const beliGasAmt = Number(findTambahanByLabel(tambsSrc, BELI_GAS_LABEL)?.jumlah) || 0;
  const atkAmt = Number(findTambahanByLabel(tambsSrc, PERSIAPAN_ATK_LABEL)?.jumlah) || 0;
  const perKaryawan = attachGasAtkToPerKaryawan(rawPerKaryawan, {
    beliGas: beliGasAmt,
    atk: atkAmt,
  });

  const waText = generateWAText({
    gajian,
    totals,
    perKaryawan,
    tambahan,
    pettycash,
    kasbonDeds,
    totalRequest,
  });
  const waTextReal = waText.replace(/\\n/g, "\n");

  async function copyText() {
    await navigator.clipboard.writeText(waTextReal);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function shareViaWA() {
    window.open(`https://wa.me/?text=${encodeURIComponent(waTextReal)}`, "_blank");
  }

  async function downloadImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current as HTMLDivElement, {
        pixelRatio: 3,
        backgroundColor: "#18120a",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `gajian-deera-${gajian.tanggal_sabtu}.png`;
      a.click();
    } finally {
      setGenerating(false);
    }
  }

  async function shareImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current as HTMLDivElement, {
        pixelRatio: 3,
        backgroundColor: "#18120a",
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `gajian-deera-${gajian.tanggal_sabtu}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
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
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-lg md:max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-aurum-border">
          <h3 className="font-display text-lg text-aurum-text">Bagikan</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex gap-2 px-4 py-3 border-b border-aurum-border">
          <button
            type="button"
            onClick={() => setTab("teks")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-body rounded-full border transition ${tab === "teks" ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft" : "border-aurum-border text-aurum-text-muted"}`}
          >
            <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
            Teks WA
          </button>
          <button
            type="button"
            onClick={() => setTab("gambar")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-body rounded-full border transition ${tab === "gambar" ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft" : "border-aurum-border text-aurum-text-muted"}`}
          >
            <Image className="w-3.5 h-3.5" aria-hidden="true" />
            Gambar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {tab === "teks" ? (
            <>
              <pre className="whitespace-pre-wrap font-mono text-xs bg-aurum-surface-raised p-3 text-aurum-text">
                {waTextReal}
              </pre>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={copyText}
                  className="flex-1 py-2 text-xs font-body tracking-[0.1em] uppercase border border-aurum-border text-aurum-text-muted hover:border-aurum-accent transition"
                >
                  {copied ? "✓ Tersalin" : "Salin Teks"}
                </button>
                <button
                  type="button"
                  onClick={shareViaWA}
                  className="flex-1 py-2 text-xs font-body tracking-[0.1em] uppercase bg-aurum-accent text-aurum-on-accent hover:bg-aurum-accent-hover transition"
                >
                  Buka di WA
                </button>
              </div>
            </>
          ) : (
            <>
              <ScaleToFitPreview contentWidth={420}>
                <GajianShareCard
                  ref={cardRef}
                  gajian={gajian}
                  totals={totals}
                  perKaryawan={perKaryawan}
                  tambahan={tambahan}
                  pettycash={pettycash}
                  kasbonDeds={kasbonDeds}
                  totalRequest={totalRequest}
                />
              </ScaleToFitPreview>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={generating}
                  onClick={downloadImage}
                  className="flex-1 py-2 text-xs font-body tracking-[0.1em] uppercase border border-aurum-border text-aurum-text-muted hover:border-aurum-accent transition disabled:opacity-50"
                >
                  {generating ? "Memproses..." : "Unduh Gambar"}
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={shareImage}
                  className="flex-1 py-2 text-xs font-body tracking-[0.1em] uppercase bg-aurum-accent text-aurum-on-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
                >
                  Bagikan Gambar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

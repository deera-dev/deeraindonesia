import { Button, Modal, Tabs } from "@deera/shared/components/aurum";
import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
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
    <Modal open title="Bagikan" onClose={onClose}>
      <Tabs
        label="Cara membagikan"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "teks", label: "Teks WA" },
          { value: "gambar", label: "Gambar" },
        ]}
      />
      <div className="pt-4">
        {tab === "teks" ? (
          <>
            <pre className="whitespace-pre-wrap font-mono text-xs bg-aurum-surface-raised p-3 text-aurum-text">
              {waTextReal}
            </pre>
            <div className="flex gap-2 mt-3">
              <Button variant="outline" className="flex-1" onClick={copyText}>
                {copied ? "Tersalin" : "Salin Teks"}
              </Button>
              <Button className="flex-1" onClick={shareViaWA}>
                Buka di WA
              </Button>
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
              <Button
                variant="outline"
                className="flex-1"
                disabled={generating}
                onClick={downloadImage}
              >
                {generating ? "Memproses..." : "Unduh Gambar"}
              </Button>
              <Button className="flex-1" disabled={generating} onClick={shareImage}>
                Bagikan Gambar
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

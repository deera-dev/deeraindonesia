import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { useFinalizeGajian, useRingkasanValues } from "../hooks";
import type { GajianMinggu, GajianTotals } from "../schema";
import { buildKasbonDeductionsPayload, cleanTambahan } from "../utils";
import PerKaryawan from "./PerKaryawan";
import RingkasanTotals from "./RingkasanTotals";
import ShareModal from "./ShareModal";

export default function TabRingkasan({
  gajianId,
  gajian,
  compact = false,
}: {
  gajianId: string;
  gajian: GajianMinggu;
  compact?: boolean;
}) {
  const v = useRingkasanValues(gajianId, gajian);
  const finalizeGajian = useFinalizeGajian();
  const [finalizing, setFinalizing] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const {
    isFinal,
    totals,
    kasbon,
    kasbonDeds,
    fullTambahan,
    pettycash,
    totalRequest,
    shareKasbonDeds,
    clearDraft,
  } = v;

  const askConfirm = useConfirm();

  async function handleFinalize() {
    if (
      !(await askConfirm({
        title: "Finalisasi gajian periode ini?",
        message: "Setelah final, data gaji periode ini tidak bisa diubah lagi.",
        confirmLabel: "Ya, Finalisasi",
      }))
    )
      return;
    setFinalizing(true);
    try {
      await finalizeGajian(gajian, {
        totals: totals as GajianTotals,
        pettycash: Number(pettycash) || 0,
        tambahan: cleanTambahan(fullTambahan),
        kasbon,
        kasbonDeductions: buildKasbonDeductionsPayload(kasbon, kasbonDeds),
        totalRequest,
      });
      clearDraft();
      toast.success("Gajian difinalisasi.");
    } catch (err) {
      toast.error(errorText("Gajian belum difinalisasi.", err));
    } finally {
      setFinalizing(false);
    }
  }

  if (compact) return <RingkasanTotals gajian={gajian} v={v} />;

  return (
    <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)] items-start">
      <div className="space-y-4 xl:sticky xl:top-20">
        <RingkasanTotals gajian={gajian} v={v} />
        <div className="flex gap-2">
          {isFinal ? (
            <span className="flex-1 text-center py-2.5 text-xs font-body tracking-[0.12em] uppercase border border-aurum-success text-aurum-success">
              ✓ Final
            </span>
          ) : (
            <button
              type="button"
              onClick={handleFinalize}
              disabled={finalizing}
              className="flex-1 py-2.5 text-xs font-body tracking-[0.12em] uppercase bg-aurum-accent text-aurum-on-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {finalizing ? "Memproses..." : "Finalisasi Gajian"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="flex-1 py-2.5 text-xs font-body tracking-[0.12em] uppercase border border-aurum-border text-aurum-text-muted hover:border-aurum-accent transition"
          >
            📤 Bagikan Ringkasan
          </button>
        </div>
      </div>

      <PerKaryawan gajianId={gajianId} kasbonDeds={shareKasbonDeds} />

      {showShare && (
        <ShareModal
          gajian={gajian}
          totals={totals}
          gajianId={gajianId}
          tambahan={fullTambahan}
          pettycash={pettycash}
          kasbonDeds={shareKasbonDeds}
          totalRequest={totalRequest}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}

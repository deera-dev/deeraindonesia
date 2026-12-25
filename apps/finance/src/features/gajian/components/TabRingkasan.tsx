import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { CircleCheck } from "lucide-react";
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
        title: "Kunci gajian periode ini?",
        message: "Setelah final, data gaji periode ini tidak bisa diubah lagi.",
        confirmLabel: "Ya, Kunci",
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
      toast.success("Gajian dikunci.");
    } catch (err) {
      toast.error(errorText("Gajian belum dikunci.", err));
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
            <p className="flex-1 flex items-center justify-center gap-2 py-2.5 font-body text-sm text-aurum-success">
              <CircleCheck className="w-4 h-4" aria-hidden="true" />
              Gajian sudah dikunci
            </p>
          ) : (
            <Button className="flex-1" onClick={handleFinalize} loading={finalizing}>
              {finalizing ? "Memproses..." : "Kunci Gajian"}
            </Button>
          )}
          <Button variant="outline" className="flex-1" onClick={() => setShowShare(true)}>
            Bagikan
          </Button>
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

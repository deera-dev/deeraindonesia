import { Button, Fold } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtWaktu } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import {
  useAutosaveTambahan,
  useFinalizeGajian,
  useJahitTeam,
  useRetryFailedLoads,
  useRingkasanValues,
} from "../hooks";
import type { GajianMinggu, GajianTotals } from "../schema";
import type { TimKey } from "../utils";
import BelumMasuk from "./BelumMasuk";
import BukaKunciModal from "./BukaKunciModal";
import DibayarKe from "./DibayarKe";
import LoadError from "./LoadError";
import RingkasanTotals from "./RingkasanTotals";
import ShareModal from "./ShareModal";
import TambahanPanel from "./TambahanPanel";
import TimKosong from "./TimKosong";

const isLaptop = () => window.matchMedia?.("(min-width: 1024px)").matches ?? false;

interface CekKunciProps {
  gajianId: string;
  gajian: GajianMinggu;
  karyawanList?: Karyawan[];
  onOpen?: (tim: TimKey) => void;
}

const NOBODY: Karyawan[] = [];

/** Last look at a week: extras, who gets what, then lock and share. */
export default function CekKunci({
  gajianId,
  gajian,
  karyawanList = NOBODY,
  onOpen,
}: CekKunciProps) {
  const v = useRingkasanValues(gajianId, gajian);
  const finalizeGajian = useFinalizeGajian();
  const retryLoads = useRetryFailedLoads();
  const askConfirm = useConfirm();
  const [finalizing, setFinalizing] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const autosave = useAutosaveTambahan(gajianId, v, finalizing);
  const { isFinal, totals, hasDraft, clearDraft } = v;
  const waiting = useJahitTeam(gajianId, karyawanList, !isFinal).groups.map((g) => g.nama);
  const canUnlock = isFinal && !!gajian.unlock_log;
  const lastUnlock = gajian.unlock_log?.at(-1);

  // A phone that still holds old typing would write it back once the week is unlocked.
  useEffect(() => {
    if (isFinal && hasDraft) clearDraft();
  }, [isFinal, hasDraft, clearDraft]);

  async function handleFinalize() {
    const ok = await askConfirm({
      title: "Kunci gajian periode ini?",
      message: `${
        waiting.length > 0
          ? `Kartu ${waiting.join(", ")} belum masuk gajian, jadi belum ikut dibayar. `
          : ""
      }Setelah final, data gaji periode ini tidak bisa diubah lagi.`,
      confirmLabel: "Ya, Kunci",
    });
    if (!ok) return;
    setFinalizing(true);
    try {
      await autosave.settle();
      await finalizeGajian(gajian, {
        totals: totals as GajianTotals,
        ...autosave.payload,
        kasbon: v.kasbon,
      });
      v.clearDraft();
      toast.success("Gajian dikunci.");
    } catch (err) {
      toast.error(errorText("Gajian belum dikunci.", err));
    } finally {
      setFinalizing(false);
    }
  }

  return (
    <BarPage
      summary="Total mingguan"
      total={fmtRp(v.totalRequest)}
      bar={
        isFinal ? (
          <Button variant="highlight" onClick={() => setShowShare(true)}>
            Bagikan
          </Button>
        ) : (
          <Button
            variant="highlight"
            onClick={handleFinalize}
            loading={finalizing}
            disabled={!v.ready}
          >
            {finalizing ? "Memproses..." : "Kunci Gajian"}
          </Button>
        )
      }
    >
      {v.loadFailed && (
        <LoadError onRetry={retryLoads}>
          Data kasbon atau total gaji belum bisa dimuat, jadi gajian belum bisa disimpan atau
          dikunci.
        </LoadError>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_420px] items-start">
        <div className="space-y-4 lg:order-2">
          {isFinal && (
            <p className="flex items-center gap-2 px-1 font-body text-sm font-bold text-aurum-success">
              <CircleCheck size={18} aria-hidden="true" />
              Gajian sudah dikunci
            </p>
          )}
          {canUnlock && (
            <Button variant="outline" className="w-full" onClick={() => setShowUnlock(true)}>
              Buka kunci
            </Button>
          )}
          {isFinal && !canUnlock && (
            <p className="px-1 font-body text-sm text-aurum-text-muted">
              Buka kunci belum bisa dipakai, karena belum dipasang di server.
            </p>
          )}
          {lastUnlock && (
            <p className="px-1 font-body text-sm text-aurum-text-muted">
              Kunci terakhir dibuka {fmtWaktu(lastUnlock.at)}
              {lastUnlock.by ? `, oleh ${lastUnlock.by}` : ""}.
            </p>
          )}
          <Fold title="Hitungan" summary={fmtRp(v.totalGaji)} defaultOpen={isLaptop()}>
            <RingkasanTotals gajian={gajian} v={v} />
          </Fold>
          {!isFinal && (
            <>
              <BelumMasuk names={waiting} onOpen={onOpen && (() => onOpen("Jahit"))} />
              <TimKosong gajianId={gajianId} onOpen={onOpen} />
              <TambahanPanel v={v} autosave={autosave} />
            </>
          )}
        </div>
        <div className="min-w-0 lg:order-1">
          <DibayarKe gajianId={gajianId} gajian={gajian} v={v} />
          {!isFinal && (
            <Button
              variant="outline"
              className="w-full mt-4 lg:w-auto lg:min-w-[200px]"
              disabled={!v.ready}
              onClick={() => setShowShare(true)}
            >
              Bagikan draf
            </Button>
          )}
        </div>
      </div>

      {showShare && (
        <ShareModal
          gajian={gajian}
          totals={totals}
          gajianId={gajianId}
          tambahan={v.fullTambahan}
          pettycash={v.pettycash}
          kasbonDeds={v.shareKasbonDeds}
          totalRequest={v.totalRequest}
          onClose={() => setShowShare(false)}
        />
      )}
      {showUnlock && <BukaKunciModal gajianId={gajianId} onClose={() => setShowUnlock(false)} />}
    </BarPage>
  );
}

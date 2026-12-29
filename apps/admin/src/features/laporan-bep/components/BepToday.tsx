import { Figure } from "@deera/shared/components/aurum";
import type { BepFigures } from "../hooks";
import { fmtPcs, LOC_LABEL } from "../utils";

export default function BepToday({
  isMarketDay,
  todayLoc,
  todayLedger,
}: Pick<BepFigures, "isMarketDay" | "todayLoc" | "todayLedger">) {
  if (!isMarketDay || !todayLedger) {
    return (
      <section className="rounded-[22px] bg-aurum-surface p-4 font-body">
        <h2 className="text-base font-extrabold text-aurum-text">Hari ini</h2>
        <p className="text-sm text-aurum-text-muted">
          {isMarketDay
            ? "Hitungan hari ini belum ada."
            : "Hari ini bukan hari pasar, jadi tidak ada target harian."}
        </p>
      </section>
    );
  }

  const { targetPcsHariIni: target, pcsLakuAktual: laku } = todayLedger;
  const status =
    target <= 0
      ? "Sudah tertutup tabungan, target hari ini 0 pcs."
      : laku >= target
        ? "Target hari ini sudah tercapai."
        : `Kurang ${fmtPcs(target - laku)} pcs lagi supaya balik modal hari ini.`;

  return (
    <section aria-label="Hari ini" className="space-y-2 font-body">
      <h2 className="px-1 text-base font-extrabold text-aurum-text">
        Hari ini di {LOC_LABEL[todayLoc]}
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <Figure label="Sudah laku" value={`${fmtPcs(laku)} pcs`} highlight />
        <Figure label="Target" value={`${fmtPcs(target)} pcs`} />
      </div>
      <div className="rounded-[22px] bg-aurum-surface p-4 space-y-2">
        <p
          className={`text-sm font-bold ${laku >= target ? "text-aurum-success" : "text-aurum-text"}`}
        >
          {status}
        </p>
        {target > 0 && (
          <div className="w-full h-2 bg-aurum-border rounded-full overflow-hidden">
            <div
              data-testid="bep-progress"
              className="h-full bg-aurum-accent transition-all"
              style={{ width: `${Math.min(100, (laku / target) * 100)}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}

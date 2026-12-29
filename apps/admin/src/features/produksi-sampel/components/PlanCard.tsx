import { Button } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import type { Sampel } from "../schema";
import {
  ageDays,
  isMacet,
  type NextStepKey,
  needsAction,
  nextStep,
  planFotos,
  planTitle,
  stageNote,
} from "../utils";

export interface PlanCardProps {
  sampel: Sampel;
  now?: Date;
  stacked?: boolean;
  busy?: boolean;
  onOpen: (sampel: Sampel) => void;
  onStep: (key: NextStepKey, sampel: Sampel) => void;
}

export default function PlanCard({ sampel, now, stacked, busy, onOpen, onStep }: PlanCardProps) {
  const thumb = planFotos(sampel)[0];
  const step = nextStep(sampel);
  const days = ageDays(sampel, now);
  const macet = isMacet(sampel, now);
  const title = planTitle(sampel);
  const bahan = (sampel.bahan_items ?? [])
    .map((b) => b?.nama_bahan)
    .filter((n) => n && n !== title)
    .join(", ");
  const strong = sampel.status !== "planning" && needsAction(sampel, now);

  return (
    <article
      className={`p-3 rounded-[22px] bg-aurum-surface ${
        stacked ? "space-y-2.5" : "flex items-center gap-2"
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(sampel)}
        aria-label={`Buka ${title}`}
        className="flex-1 min-w-0 w-full flex items-center gap-3 text-left"
      >
        {thumb ? (
          <img
            src={cldUrl(thumb, { width: 120, height: 156, crop: "fill" })}
            alt=""
            className="shrink-0 w-12 h-16 rounded-2xl object-cover bg-aurum-surface-raised"
          />
        ) : (
          <span
            aria-hidden="true"
            className="shrink-0 w-12 h-16 rounded-2xl bg-aurum-surface-raised"
          />
        )}
        <span className="flex-1 min-w-0">
          <span className="block font-body text-base font-bold leading-snug text-aurum-text break-words">
            {title}
          </span>
          {bahan && (
            <span className="block font-body text-sm text-aurum-text-muted truncate">{bahan}</span>
          )}
          <span className="block font-body text-sm text-aurum-text-muted">{stageNote(sampel)}</span>
          {macet && (
            <span className="block font-body text-sm font-semibold text-aurum-warning">
              {days} hari di tahap ini
            </span>
          )}
        </span>
      </button>
      {step && (
        <Button
          size="sm"
          className={stacked ? "w-full" : "shrink-0"}
          variant={strong ? "primary" : "outline"}
          loading={busy}
          onClick={() => onStep(step.key, sampel)}
        >
          {step.label}
        </Button>
      )}
    </article>
  );
}

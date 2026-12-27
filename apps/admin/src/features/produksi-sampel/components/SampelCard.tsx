import { Badge, Button } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import OverflowMenu, { type OverflowMenuItem } from "../../../shared/components/OverflowMenu";
import type { Sampel } from "../schema";
import {
  ageDays,
  ageLabel,
  isMacet,
  isSedangDibuat,
  isWoSelesai,
  type NextStepKey,
  nextStep,
  stageLabel,
} from "../utils";

type SampelAction = (sampel: Sampel) => void;

export interface SampelCardHandlers {
  onOpen?: SampelAction;
  onEdit?: SampelAction;
  onEditPlan?: SampelAction;
  onDelete?: SampelAction;
  onReview?: SampelAction;
  onWoSampel?: SampelAction;
  onSampelJadi?: SampelAction;
  onApproveRepeat?: SampelAction;
  onOpenRiwayat?: SampelAction;
  onWorkOrder?: SampelAction;
  onWoSelesai?: (sampel: Sampel, selesai: boolean) => void;
  onPotong?: SampelAction;
  onMundur?: SampelAction;
}

type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const STAGE_TONE: Record<string, Tone> = {
  Rencana: "neutral",
  "Produksi ulang": "neutral",
  "Sedang dibuat": "info",
  "Perlu dinilai": "warning",
  "Siap potong": "success",
  "WO dibuat": "neutral",
  Selesai: "success",
  Ditahan: "warning",
  Ditolak: "danger",
};

export function sampelThumb(sampel: Sampel): string | undefined {
  const bahan = (sampel.bahan_items ?? []).map((b) => b?.foto).filter(Boolean) as string[];
  const refs = [...bahan, sampel.bahan_foto, ...(sampel.model_foto ?? [])].filter(
    (u): u is string => !!u,
  );
  return sampel.status === "planning" ? refs[0] : (sampel.foto?.[0] ?? refs[0]);
}

export function mundurLabelFor(sampel: Sampel): string | null {
  if (isWoSelesai(sampel)) return "Kembali ke Work Order";
  if (sampel.status === "approved") return "Kembali ke Sampel";
  if (sampel.status === "draft" || isSedangDibuat(sampel)) return "Kembali ke Rencana";
  return null;
}

export function sampelMenuItems(
  sampel: Sampel,
  h: SampelCardHandlers,
  { withDetail = true }: { withDetail?: boolean } = {},
): OverflowMenuItem[] {
  const items: OverflowMenuItem[] = [];
  if (withDetail && h.onOpen) {
    items.push({ key: "detail", label: "Lihat detail", onClick: () => h.onOpen?.(sampel) });
  }
  if (sampel.status === "planning" && h.onEditPlan) {
    items.push({ key: "edit-plan", label: "Edit rencana", onClick: () => h.onEditPlan?.(sampel) });
  }
  if (sampel.status === "draft" && h.onEdit) {
    items.push({ key: "edit", label: "Edit foto sampel", onClick: () => h.onEdit?.(sampel) });
  }
  if (isSedangDibuat(sampel) && h.onWoSampel) {
    items.push({
      key: "wo-sampel",
      label: "Lihat WO Sampel",
      onClick: () => h.onWoSampel?.(sampel),
    });
  }
  if (sampel.status === "approved" && (sampel.wo_sizes?.length ?? 0) > 0 && h.onWorkOrder) {
    items.push({ key: "wo", label: "Lihat Work Order", onClick: () => h.onWorkOrder?.(sampel) });
  }
  if (
    sampel.status === "approved" &&
    !isWoSelesai(sampel) &&
    (sampel.wo_sizes?.length ?? 0) > 0 &&
    h.onWoSelesai
  ) {
    items.push({
      key: "selesai",
      label: "Tandai sudah dipotong",
      onClick: () => h.onWoSelesai?.(sampel, true),
    });
  }
  if (h.onOpenRiwayat) {
    items.push({ key: "riwayat", label: "Riwayat", onClick: () => h.onOpenRiwayat?.(sampel) });
  }
  const mundur = mundurLabelFor(sampel);
  if (mundur && h.onMundur) {
    items.push({ key: "mundur", label: mundur, onClick: () => h.onMundur?.(sampel) });
  }
  if (h.onDelete) {
    items.push({
      key: "hapus",
      label: "Hapus",
      onClick: () => h.onDelete?.(sampel),
      destructive: true,
    });
  }
  return items;
}

export function runNextStep(key: NextStepKey, sampel: Sampel, h: SampelCardHandlers) {
  if (key === "siap") h.onApproveRepeat?.(sampel);
  else if (key === "mulai") h.onWoSampel?.(sampel);
  else if (key === "jadi") h.onSampelJadi?.(sampel);
  else if (key === "nilai") h.onReview?.(sampel);
  else if (key === "wo") h.onWorkOrder?.(sampel);
  else if (key === "potong") h.onPotong?.(sampel);
}

export default function SampelCard({
  sampel,
  now,
  ...handlers
}: SampelCardHandlers & { sampel: Sampel; now?: Date }) {
  const thumb = sampelThumb(sampel);
  const step = nextStep(sampel);
  const macet = isMacet(sampel, now);
  const stage = stageLabel(sampel);
  const info = [sampel.is_repeat ? sampel.repeat_dari_kode : null, ageLabel(ageDays(sampel, now))]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="bg-aurum-surface rounded-[22px] p-3 flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => handlers.onOpen?.(sampel)}
          aria-label={`Buka ${sampel.nama}`}
          className="flex-1 min-w-0 flex items-start gap-3 text-left"
        >
          {thumb ? (
            <img
              src={cldUrl(thumb, { width: 96, height: 128, crop: "fill" })}
              className="shrink-0 w-11 h-14 rounded-xl object-cover bg-aurum-surface-raised"
              alt=""
            />
          ) : (
            <span className="shrink-0 w-11 h-14 rounded-xl bg-aurum-surface-raised" aria-hidden />
          )}
          <span className="flex-1 min-w-0 flex flex-col gap-0.5 pt-0.5">
            <span className="font-body font-bold text-sm text-aurum-text">{sampel.nama}</span>
            {info && <span className="font-body text-xs text-aurum-text-muted">{info}</span>}
          </span>
        </button>
        <OverflowMenu
          label={`Aksi lain untuk ${sampel.nama}`}
          items={sampelMenuItems(sampel, handlers)}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        {macet ? (
          <Badge status="danger">Macet</Badge>
        ) : (
          <Badge status={STAGE_TONE[stage] ?? "neutral"}>{stage}</Badge>
        )}
        {step && (
          <Button
            size="sm"
            variant={step.key === "siap" ? "highlight" : "primary"}
            onClick={() => runNextStep(step.key, sampel, handlers)}
          >
            {step.label}
          </Button>
        )}
      </div>
    </div>
  );
}

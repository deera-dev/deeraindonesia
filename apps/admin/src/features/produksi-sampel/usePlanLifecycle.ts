import {
  useApproveRepeatMutation,
  useCreatePlanningMutation,
  useLogWorkOrderMutation,
  useSaveWoDraftMutation,
} from "./queries";
import type { NewPlan, PlanningEntry, Sampel, ZonaCatatan } from "./schema";
import { useWoDraftStore } from "./store";
import { planLabel } from "./utils";

function useClearWoDraft() {
  return useWoDraftStore((s) => s.clearDraft);
}

export function useStartSampel() {
  const { mutateAsync } = useLogWorkOrderMutation();
  return (sampel: Sampel) =>
    mutateAsync({
      sampel,
      sizes: sampel.wo_sizes ?? [],
      zonaCatatan: sampel.wo_catatan_zona ?? null,
    });
}

export function useResetWoSizes() {
  const { mutateAsync } = useSaveWoDraftMutation();
  const clearDraft = useClearWoDraft();
  return async (sampel: Sampel) => {
    const local = useWoDraftStore.getState().drafts[sampel.id];
    if (!local && !sampel.wo_sizes?.length) return;
    const zonaCatatan = local?.zonaCatatan ?? sampel.wo_catatan_zona ?? null;
    await mutateAsync({ sampel, sizes: [], zonaCatatan });
    clearDraft(sampel.id);
  };
}

export function useCreatePlan() {
  const { mutateAsync: create } = useCreatePlanningMutation();
  const { mutateAsync: saveDraft } = useSaveWoDraftMutation();
  const { mutateAsync: approve } = useApproveRepeatMutation();
  const start = useStartSampel();
  const keepLocal = useWoDraftStore((s) => s.saveDraft);

  return async (plan: NewPlan): Promise<Sampel> => {
    const entry: PlanningEntry = {
      nama: planLabel(plan.bahanItems[0]?.nama_bahan, plan.repeat?.kode),
      tanggal: plan.tanggal,
      ...(plan.repeat ? { repeat: { id: plan.repeat.id, kode: plan.repeat.kode } } : {}),
    };
    const created = await create({
      entry,
      bahanFotoUrl: null,
      modelFotoUrls: plan.fotos,
      bahanItems: plan.bahanItems,
      urutan: 0,
    });
    const notes: ZonaCatatan | null = plan.notes ?? null;
    let row: Sampel = {
      ...created,
      repeat_dari_id: plan.repeat?.id ?? null,
      repeat_dari_kode: plan.repeat?.kode ?? null,
    };
    if (notes && Object.keys(notes).length > 0) {
      row = { ...row, wo_catatan_zona: notes };
      await saveDraft({ sampel: row, sizes: [], zonaCatatan: notes }).catch(() =>
        keepLocal(row.id, { sizes: [], zonaCatatan: notes }),
      );
    }
    if (!plan.repeat) return row;
    if (plan.withSampel) {
      await start(row);
      return { ...row, wo_sampel_at: new Date().toISOString() };
    }
    await approve({ sampel: row, foto: [], catatan: null });
    return { ...row, status: "approved" };
  };
}

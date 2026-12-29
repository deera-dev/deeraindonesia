import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyMediaErrorMessage } from "@deera/shared/lib/mediaUpload";
import { useState } from "react";
import { batchErrorText, lostPriceText } from "../produksi-record";
import {
  useApproveRepeatMutation,
  useDeleteSampelMutation,
  useMarkSampelDibuatMutation,
  useMundurStepMutation,
  useSaveBatchDecisionsMutation,
  useSetWoSelesaiMutation,
  useTogglePinnedMutation,
  useUpdatePlanningMutation,
  useUpdateSampelMutation,
} from "./queries";
import type { Decision, NewPlan, PlanEdit, Sampel } from "./schema";
import { type CutInput, useCutPlan } from "./useCutPlan";
import { uploadPhotos } from "./usePhotoUploads";
import { useCreatePlan, useResetWoSizes, useStartSampel } from "./usePlanLifecycle";
import { planTitle } from "./utils";

const DECIDED: Record<string, string> = {
  approve: "diterima, tinggal dipotong",
  ditahan: "ditahan",
  reject: "ditolak, masuk arsip",
};

export function usePlanActions() {
  const createPlan = useCreatePlan();
  const startSampel = useStartSampel();
  const resetWoSizes = useResetWoSizes();
  const cutPlan = useCutPlan();
  const { mutateAsync: markSampelDibuat } = useMarkSampelDibuatMutation();
  const { mutateAsync: approveRepeat } = useApproveRepeatMutation();
  const { mutateAsync: saveDecisions } = useSaveBatchDecisionsMutation();
  const { mutateAsync: setWoSelesai } = useSetWoSelesaiMutation();
  const { mutateAsync: mundurStep } = useMundurStepMutation();
  const { mutateAsync: updatePlanning } = useUpdatePlanningMutation();
  const { mutateAsync: updateSampel } = useUpdateSampelMutation();
  const { mutateAsync: togglePinned } = useTogglePinnedMutation();
  const { mutateAsync: deleteSampel } = useDeleteSampelMutation();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function run<T>(id: string, what: string, action: () => Promise<T>): Promise<T | null> {
    setBusyId(id);
    try {
      return await action();
    } catch (err) {
      toast.error(batchErrorText(what, err));
      return null;
    } finally {
      setBusyId(null);
    }
  }

  const goBack = (s: Sampel) =>
    run(s.id, "mengembalikan tahap", async () => {
      if (await mundurStep(s)) toast.success("Balik ke tahap sebelumnya");
      return true;
    });

  const start = (s: Sampel) =>
    run(s.id, "memulai sampel", async () => {
      await startSampel(s);
      const started = { ...s, wo_sampel_at: new Date().toISOString() };
      toast.undo(`${planTitle(s)} masuk Sampel`, () => void goBack(started));
      return true;
    });

  const readyToCut = (s: Sampel) =>
    run(s.id, "menyiapkan produksi ulang", async () => {
      await resetWoSizes(s);
      await approveRepeat({ sampel: s, foto: s.foto ?? [], catatan: null });
      toast.success(`${planTitle(s)} siap dipotong`);
      return true;
    });

  const sampelDone = (s: Sampel, files: File[]) =>
    run(s.id, "menyimpan foto sampel", async () => {
      const foto = await uploadPhotos(files).catch((err) => {
        toast.error(friendlyMediaErrorMessage(err));
        return null;
      });
      if (!foto) return null;
      await markSampelDibuat({ id: s.id, nomor: s.nomor, nama: s.nama, foto });
      toast.success("Foto sampel masuk, tinggal dinilai");
      return true;
    });

  const decide = (s: Sampel, decision: Decision) =>
    run(s.id, "menyimpan keputusan", async () => {
      if (decision.choice === "approve") await resetWoSizes(s);
      await saveDecisions({ decisions: { [s.id]: decision }, sampelMap: { [s.id]: s } });
      toast.success(`${planTitle(s)} ${DECIDED[decision.choice ?? ""] ?? "disimpan"}`);
      return true;
    });

  const cut = (s: Sampel, input: CutInput) =>
    run(s.id, "menyimpan potongan", async () => {
      const r = await cutPlan(s, input);
      toast.success(`${r.kode} dipotong, ${r.total} pcs`);
      if (r.cardsFailed) toast.warn("Kartu jahitnya belum jadi. Buka batch-nya, simpan ulang.");
      if (r.lostPrices?.length) toast.warn(lostPriceText(r.lostPrices));
      if (r.noHpp) toast.warn(`HPP ${r.kode} belum ada. Isi biar pemakaian bahannya kecatat.`);
      if (r.notMarked) toast.warn("Batch-nya udah jadi. Tandai sudah dipotong lewat menu.");
      return true;
    });

  const markCut = (s: Sampel) =>
    run(s.id, "menandai sudah dipotong", async () => {
      await setWoSelesai({ sampel: s, selesai: true });
      toast.undo(`${planTitle(s)} pindah ke Dipotong`, () => void goBack(s));
      return true;
    });

  const create = (plan: NewPlan) =>
    run("new", "menyimpan rencana", async () => {
      const row = await createPlan(plan);
      toast.success(`${planTitle(row)} kesimpan`);
      return row;
    });

  const edit = (s: Sampel, { fotos, bahanItems }: PlanEdit) =>
    run(s.id, "menyimpan perubahan", async () => {
      const base = { id: s.id, nomor: s.nomor, nama: s.nama };
      if (s.status === "draft") await updateSampel({ ...base, tanggal: s.tanggal, foto: fotos });
      else {
        const tanggal = s.tanggal ?? "";
        await updatePlanning({ ...base, tanggal, modelFotoUrls: fotos, bahanItems });
      }
      toast.success("Perubahan disimpan");
      return true;
    });

  const pin = (s: Sampel) =>
    run(s.id, "mengubah urutan", () => togglePinned({ id: s.id, pinned: !s.pinned }));

  const remove = (s: Sampel) =>
    run(s.id, "menghapus rencana", async () => {
      await deleteSampel(s.id);
      toast.success("Rencana dihapus");
      return true;
    });

  return {
    busyId,
    goBack,
    start,
    readyToCut,
    sampelDone,
    decide,
    cut,
    markCut,
    create,
    edit,
    pin,
    remove,
  };
}

export type PlanActions = ReturnType<typeof usePlanActions>;

import { useLogWorkOrderMutation, useSampelProduksiQuery, useSampelsQuery } from "./queries";

export { shareForApproval } from "./shareApproval";
export type { CutInput } from "./useCutPlan";
export { type PhotoItem, usePhotoUploads } from "./usePhotoUploads";
export { type PlanActions, usePlanActions } from "./usePlanActions";
export { useWorkOrder } from "./useWorkOrder";
export { useWorkOrderExport } from "./useWorkOrderExport";
export { planFotos, planTitle, sortPlans, splitWarna, stageOf, suggestKode } from "./utils";

export function useSampels() {
  const { data, isLoading } = useSampelsQuery();
  return { sampels: data ?? [], loading: isLoading };
}

export function useLogWorkOrder() {
  const { mutateAsync } = useLogWorkOrderMutation();
  return (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params);
}

export function useSampelProduksi(id: string | null | undefined) {
  const { data } = useSampelProduksiQuery(id);
  return data ?? null;
}

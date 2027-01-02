import {
  useApplyKoreksiStokMutation,
  useDeleteProductCascadeMutation,
  useDikirimByKodeQuery,
  useKodeBelumKePasarQuery,
  useKolaseByKodeQuery,
  usePolaBukuPotonganQuery,
  useProducedByKodeQuery,
  useProductAchievementsQuery,
  useProductBadgeHistoryQuery,
  useProductBadgeReasonQuery,
  useProductBadgesQuery,
  useProductPriceHistoryQuery,
  useRejectsQuery,
  useReturByKodeQuery,
  useSalesByKodeQuery,
  useSalesDetailByKodeQuery,
  useSaveProductMutation,
  useSoldQtyMapQuery,
  useStokMapQuery,
  useStokWarnaByKodeQuery,
  useStokWarnaRowsQuery,
  useToggleProductDiscontinuedMutation,
} from "./queries";
import type { KodeBelumKePasarMap } from "./schema";
import { DEFAULT_PRODUCT_FILTER, useProductFilterStore } from "./store";
import { sumRejectOfSize, sumReturBySize } from "./utils";

export { usePushNotification } from "./usePushNotification";

export function useStokMap() {
  const { data, refetch } = useStokMapQuery();
  return { stokMap: data ?? {}, reload: refetch };
}

export function useKodeBelumKePasar(): KodeBelumKePasarMap {
  const { data } = useKodeBelumKePasarQuery();
  return data ?? {};
}

export function useStokWarnaByKode(kode: string, options?: { enabled?: boolean }) {
  const { data, isLoading } = useStokWarnaByKodeQuery(kode, options);
  return { stokWarnaMap: data ?? {}, loading: isLoading };
}

// data = { [size]: { gudang, cideng, tegalgubug, total } } -- per ukuran,
// lihat catatan di api.js.
export function useSalesByKode(kode: string) {
  const { data, isLoading, isError } = useSalesByKodeQuery(kode);
  return { data: data ?? {}, isLoading, isError };
}

export function useReturBySize(kode: string) {
  const { data, isLoading, isError } = useReturByKodeQuery(kode);
  return { returBySize: sumReturBySize(data)[kode] ?? {}, isLoading, isError };
}

export function useRejectBySize(kode: string) {
  const { data, isLoading, isError } = useRejectsQuery(kode);
  const sizes = Object.keys(data?.[kode] ?? {});
  return {
    rejectBySize: Object.fromEntries(sizes.map((s) => [s, sumRejectOfSize(data, kode, s)])),
    isLoading,
    isError,
  };
}

export function useDikirimByKode(kode: string) {
  const { data, isLoading, isError } = useDikirimByKodeQuery(kode);
  return { data: data ?? {}, isLoading, isError };
}

export function useSalesDetailByKode(kode: string) {
  const { data, isLoading } = useSalesDetailByKodeQuery(kode);
  return { data: data ?? [], isLoading };
}

export function useProductBadges(days = 30) {
  const { data } = useProductBadgesQuery(days);
  return data ?? {};
}

export function useKolaseByKode(enabled = true) {
  const { data, isLoading } = useKolaseByKodeQuery(enabled);
  return { kolaseByKode: data ?? {}, loading: isLoading };
}

export function useProductBadgeHistory(kode: string) {
  const { data } = useProductBadgeHistoryQuery(kode);
  return data ?? [];
}

export function useProductBadgeReason(kode: string, enabled = true) {
  const { data } = useProductBadgeReasonQuery(kode, enabled);
  return data?.reason ?? null;
}

export function useProductAchievements(kode: string) {
  const { data } = useProductAchievementsQuery(kode);
  return data ?? [];
}

export function useProductPriceHistory(kode: string) {
  const { data, isLoading } = useProductPriceHistoryQuery(kode);
  return { history: data ?? [], loading: isLoading };
}

export function useSoldQtyMap() {
  const { data } = useSoldQtyMapQuery();
  return data ?? {};
}

export function useProducedByKode(kode: string) {
  const { data, isLoading, isError } = useProducedByKodeQuery(kode);
  return { producedBySize: data ?? {}, isLoading, isError };
}

export function useSaveProduct() {
  const { mutateAsync } = useSaveProductMutation();
  return (payload: Parameters<typeof mutateAsync>[0]) => mutateAsync(payload);
}

export function useDeleteProductCascade() {
  const { mutateAsync } = useDeleteProductCascadeMutation();
  return (kode: string) => mutateAsync(kode);
}

export function useToggleProductDiscontinued() {
  const { mutateAsync } = useToggleProductDiscontinuedMutation();
  return (kode: string, discontinued: boolean) => mutateAsync({ kode, discontinued });
}

export function useStokWarnaRows(kode: string, size: string) {
  const { data, isLoading } = useStokWarnaRowsQuery(kode, size);
  return { rows: data ?? [], loading: isLoading };
}

export function usePolaBukuPotongan(kode: string) {
  const { data, isLoading } = usePolaBukuPotonganQuery(kode);
  return { pola: data ?? null, loading: isLoading };
}

export function useApplyKoreksiStok() {
  const { mutateAsync, isPending } = useApplyKoreksiStokMutation();
  return {
    apply: (payload: Parameters<typeof mutateAsync>[0]) => mutateAsync(payload),
    applying: isPending,
  };
}

export function useProductFilter() {
  const applied = useProductFilterStore((s) => s.applied);
  const draft = useProductFilterStore((s) => s.draft);
  const isModalOpen = useProductFilterStore((s) => s.isModalOpen);
  const openModal = useProductFilterStore((s) => s.openModal);
  const closeModal = useProductFilterStore((s) => s.closeModal);
  const setDraft = useProductFilterStore((s) => s.setDraft);
  const applyDraft = useProductFilterStore((s) => s.applyDraft);
  const patchApplied = useProductFilterStore((s) => s.patchApplied);
  const resetAll = useProductFilterStore((s) => s.resetAll);

  const hasActiveFilter = (Object.keys(DEFAULT_PRODUCT_FILTER) as Array<keyof typeof applied>).some(
    (key) => applied[key] !== DEFAULT_PRODUCT_FILTER[key],
  );

  return {
    applied,
    draft,
    isModalOpen,
    openModal,
    closeModal,
    setDraft,
    applyDraft,
    patchApplied,
    resetAll,
    hasActiveFilter,
  };
}

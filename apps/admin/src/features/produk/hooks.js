import {
  useStokMapQuery,
  useKodeBelumKePasarQuery,
  useStokWarnaByKodeQuery,
  useSalesByKodeQuery,
  useDikirimByKodeQuery,
  useReturByKodeQuery,
  useSalesDetailByKodeQuery,
  useSoldQtyMapQuery,
  useKolaseByKodeQuery,
  useProductBadgesQuery, useProductBadgeHistoryQuery, useProductBadgeReasonQuery, useProductAchievementsQuery, useProductPriceHistoryQuery,
  useProducedByKodeQuery,
  useSaveProductMutation,
  useDeleteProductCascadeMutation,
  useToggleProductDiscontinuedMutation,
  useStokWarnaRowsQuery,
  usePolaBukuPotonganQuery,
  useApplyKoreksiStokMutation,
} from "./queries";
import { useProductFilterStore, DEFAULT_PRODUCT_FILTER } from "./store";
import { sumReturBySize } from "./utils";

export { usePushNotification } from "./usePushNotification";

export function useStokMap() {
  const { data, refetch } = useStokMapQuery();
  return { stokMap: data ?? {}, reload: refetch };
}

// {kode: ["cideng","tegalgubug"]} -- lokasi pasar yg BELUM PERNAH
// dikunjungi kode itu (lihat catatan histori di api.js/migrasi RPC).
export function useKodeBelumKePasar() {
  const { data } = useKodeBelumKePasarQuery();
  return data ?? {};
}

export function useStokWarnaByKode(kode, options) {
  const { data, isLoading } = useStokWarnaByKodeQuery(kode, options);
  return { stokWarnaMap: data ?? {}, loading: isLoading };
}

// data = { [size]: { gudang, cideng, tegalgubug, total } } -- per ukuran,
// lihat catatan di api.js.
export function useSalesByKode(kode) {
  const { data, isLoading } = useSalesByKodeQuery(kode);
  return { data: data ?? {}, isLoading };
}

export function useReturBySize(kode) {
  const { data, isLoading } = useReturByKodeQuery(kode);
  return { returBySize: sumReturBySize(data)[kode] ?? {}, isLoading };
}

export function useDikirimByKode(kode) {
  const { data, isLoading } = useDikirimByKodeQuery(kode);
  return { data: data ?? {}, isLoading };
}

export function useSalesDetailByKode(kode) {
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

export function useProductBadgeHistory(kode) {
  const { data } = useProductBadgeHistoryQuery(kode);
  return data ?? [];
}

export function useProductBadgeReason(kode, enabled = true) {
  const { data } = useProductBadgeReasonQuery(kode, enabled);
  return data?.reason ?? null;
}

export function useProductAchievements(kode) {
  const { data } = useProductAchievementsQuery(kode);
  return data ?? [];
}

export function useProductPriceHistory(kode) {
  const { data, isLoading } = useProductPriceHistoryQuery(kode);
  return { history: data ?? [], loading: isLoading };
}

export function useSoldQtyMap() {
  const { data } = useSoldQtyMapQuery();
  return data ?? {};
}

export function useProducedByKode(kode) {
  const { data, isLoading } = useProducedByKodeQuery(kode);
  return { producedBySize: data ?? {}, isLoading };
}

export function useSaveProduct() {
  const { mutateAsync } = useSaveProductMutation();
  return (payload) => mutateAsync(payload);
}

export function useDeleteProductCascade() {
  const { mutateAsync } = useDeleteProductCascadeMutation();
  return (kode) => mutateAsync(kode);
}

export function useToggleProductDiscontinued() {
  const { mutateAsync } = useToggleProductDiscontinuedMutation();
  return (kode, discontinued, productMeta) => mutateAsync({ kode, discontinued, productMeta });
}

export function useStokWarnaRows(kode, size) {
  const { data, isLoading } = useStokWarnaRowsQuery(kode, size);
  return { rows: data ?? [], loading: isLoading };
}

export function usePolaBukuPotongan(kode) {
  const { data, isLoading } = usePolaBukuPotonganQuery(kode);
  return { pola: data ?? null, loading: isLoading };
}

export function useApplyKoreksiStok() {
  const { mutateAsync, isPending } = useApplyKoreksiStokMutation();
  return { apply: (payload) => mutateAsync(payload), applying: isPending };
}

export function useProductFilter() {
  const applied = useProductFilterStore((s) => s.applied);
  const draft = useProductFilterStore((s) => s.draft);
  const isModalOpen = useProductFilterStore((s) => s.isModalOpen);
  const openModal = useProductFilterStore((s) => s.openModal);
  const closeModal = useProductFilterStore((s) => s.closeModal);
  const setDraft = useProductFilterStore((s) => s.setDraft);
  const applyDraft = useProductFilterStore((s) => s.applyDraft);
  const resetAll = useProductFilterStore((s) => s.resetAll);

  const hasActiveFilter = Object.keys(DEFAULT_PRODUCT_FILTER).some(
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
    resetAll,
    hasActiveFilter,
  };
}

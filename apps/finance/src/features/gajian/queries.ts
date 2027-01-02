import {
  type QueryClient,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createGajianPeriode,
  deleteCmt,
  deleteFinishing,
  deleteGajianPeriode,
  deleteJahit,
  deleteKreatif,
  deletePotong,
  deleteQC,
  fetchCmt,
  fetchCmtVendorNames,
  fetchFinishing,
  fetchFinishingForRincian,
  fetchFinishingStatus,
  fetchFinishingStock,
  fetchGajianDetail,
  fetchGajianList,
  fetchGajianTotals,
  fetchJahit,
  fetchJahitCardById,
  fetchJahitForRincian,
  fetchJahitSetoran,
  fetchKancingHppByKode,
  fetchKaryawanIdsInGajian,
  fetchKreatif,
  fetchKreatifForRincian,
  fetchPendingCmtSetoran,
  fetchPotong,
  fetchPotongForRincian,
  fetchProdukList,
  fetchQC,
  fetchQCForRincian,
  fetchUnlockPreview,
  fetchUnpaidFinishing,
  fetchUpahJahitByKode,
  fetchUpahJahitHistoryByKode,
  finalizeGajian,
  isLockedError,
  saveCmt,
  saveFinishing,
  saveGajianRequest,
  saveJahit,
  saveKreatif,
  savePotong,
  saveQC,
  settleFinishingStock,
  syncKancingHppFromFinishing,
  syncPendingCmtIntoGajian,
  unlockGajian,
} from "./api";
import type {
  FinalizeGajianPayload,
  FinishingPayload,
  GajianRequestPayload,
  JahitPayload,
  PendingCmtGroup,
  SaveGajiArgs,
} from "./schema";

type GajianId = string | undefined;

export const gajianKeys = {
  all: ["gajian"] as const,
  list: () => ["gajian", "list"] as const,
  detail: (id: GajianId) => ["gajian", "detail", id] as const,
  totals: (id: GajianId) => ["gajian", "totals", id] as const,
  karyawanIds: (id: GajianId) => ["gajian", "karyawan-ids", id] as const,
  potong: (id: GajianId) => ["gajian", "potong", id] as const,
  jahit: (id: GajianId) => ["gajian", "jahit", id] as const,
  jahitSetoran: (karyawanId: string) => ["gajian", "jahit-setoran", karyawanId] as const,
  finishing: (id: GajianId) => ["gajian", "finishing", id] as const,
  unpaidFinishing: (id: string, kodes: string[]) =>
    ["gajian", "unpaid-finishing", id, kodes] as const,
  finishingStatus: (kode: string) => ["gajian", "finishing-status", kode] as const,
  finishingStock: (kodes: string[], id: string | null) =>
    ["gajian", "finishing-stock", id, ...kodes] as const,
  qc: (id: GajianId) => ["gajian", "qc", id] as const,
  kreatif: (id: GajianId) => ["gajian", "kreatif", id] as const,
  cmt: (id: GajianId) => ["gajian", "cmt", id] as const,
  pendingCmtSetoran: () => ["gajian", "pending-cmt-setoran"] as const,
  produk: () => ["gajian", "produk"] as const,
  cmtVendor: () => ["gajian", "cmt-vendor"] as const,
  upahJahitByKode: () => ["gajian", "upah-jahit-by-kode"] as const,
  upahJahitHistoryByKode: () => ["gajian", "upah-jahit-history-by-kode"] as const,
  kancingHppByKode: () => ["gajian", "kancing-hpp-by-kode"] as const,
  rincianPotong: (id: GajianId) => ["gajian", "rincian-potong", id] as const,
  rincianJahit: (id: GajianId) => ["gajian", "rincian-jahit", id] as const,
  rincianQC: (id: GajianId) => ["gajian", "rincian-qc", id] as const,
  rincianKreatif: (id: GajianId) => ["gajian", "rincian-kreatif", id] as const,
  rincianFinishing: (id: GajianId) => ["gajian", "rincian-finishing", id] as const,
};

function invalidateGajian(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: gajianKeys.all });
}

/** Another device locked the week: load it again, so this screen turns read only too. */
function refreshIfLocked(queryClient: QueryClient) {
  return (err: unknown) => {
    if (isLockedError(err)) invalidateGajian(queryClient);
  };
}

export function useGajianListQuery() {
  return useQuery({ queryKey: gajianKeys.list(), queryFn: fetchGajianList });
}

export function useGajianDetailQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.detail(id),
    queryFn: () => fetchGajianDetail(id!),
    enabled: !!id,
  });
}

export function useCreateGajianPeriodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tanggalSabtu: string) => createGajianPeriode(tanggalSabtu),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useDeleteGajianPeriodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteGajianPeriode(id),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useSaveGajianRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ gajianId, payload }: { gajianId: string; payload: GajianRequestPayload }) =>
      saveGajianRequest(gajianId, payload),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

/** Waits until the week on screen holds what was just saved. False when it could not load. */
export function useRefreshGajian(gajianId: string) {
  const queryClient = useQueryClient();
  return async () => {
    const queryKey = gajianKeys.detail(gajianId);
    // Joins the load that the save itself started.
    await queryClient.refetchQueries({ queryKey, exact: true }, { cancelRefetch: false });
    // Screens get the new data one tick after the cache does.
    await new Promise((done) => setTimeout(done));
    return !queryClient.getQueryState(queryKey)?.isInvalidated;
  };
}

/** Loads everything on screen that failed once more. */
export function useRetryFailedLoads() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.refetchQueries({ type: "active", predicate: (q) => q.state.status === "error" });
}

export function useFinalizeGajianMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ gajianId, payload }: { gajianId: string; payload: FinalizeGajianPayload }) =>
      finalizeGajian(gajianId, payload),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => {
      invalidateGajian(queryClient);
      queryClient.invalidateQueries({ queryKey: ["kasbon"] });
      queryClient.invalidateQueries({ queryKey: ["pettycash"] });
    },
  });
}

/** Always asked again, so the amounts shown are the ones that will be given back. */
export function useUnlockPreviewQuery(gajianId: string) {
  return useQuery({
    queryKey: ["gajian-unlock", gajianId],
    queryFn: () => fetchUnlockPreview(gajianId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export function useUnlockGajianMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: unlockGajian,
    // Also after an error: another phone may have unlocked it, or a kasbon may have changed.
    onSettled: () => {
      invalidateGajian(queryClient);
      queryClient.invalidateQueries({ queryKey: ["kasbon"] });
      queryClient.invalidateQueries({ queryKey: ["pettycash"] });
    },
  });
}

export function useGajianTotalsQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.totals(id),
    queryFn: () => fetchGajianTotals(id!),
    enabled: !!id,
  });
}

export function useKaryawanIdsInGajianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.karyawanIds(id),
    queryFn: () => fetchKaryawanIdsInGajian(id!),
    enabled: !!id,
  });
}

export function usePotongForRincianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.rincianPotong(id),
    queryFn: () => fetchPotongForRincian(id!),
    enabled: !!id,
  });
}

export function useJahitForRincianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.rincianJahit(id),
    queryFn: () => fetchJahitForRincian(id!),
    enabled: !!id,
  });
}

export function useQCForRincianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.rincianQC(id),
    queryFn: () => fetchQCForRincian(id!),
    enabled: !!id,
  });
}

export function useKreatifForRincianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.rincianKreatif(id),
    queryFn: () => fetchKreatifForRincian(id!),
    enabled: !!id,
  });
}

export function useFinishingForRincianQuery(id: GajianId) {
  return useQuery({
    queryKey: gajianKeys.rincianFinishing(id),
    queryFn: () => fetchFinishingForRincian(id!),
    enabled: !!id,
  });
}

export function usePotongQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.potong(gajianId),
    queryFn: () => fetchPotong(gajianId!),
    enabled: !!gajianId,
  });
}
export function useSavePotongMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs) => savePotong(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeletePotongMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePotong(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useJahitQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.jahit(gajianId),
    queryFn: () => fetchJahit(gajianId!),
    enabled: !!gajianId,
  });
}
export function useRefreshJahit(gajianId: GajianId) {
  const queryClient = useQueryClient();
  return () => queryClient.refetchQueries({ queryKey: gajianKeys.jahit(gajianId) });
}
/** Loads again even when the cache looks new, and throws when that fails. */
export function useFreshJahit(gajianId: string) {
  const queryClient = useQueryClient();
  return {
    rows: () =>
      queryClient.fetchQuery({
        queryKey: gajianKeys.jahit(gajianId),
        queryFn: () => fetchJahit(gajianId),
        staleTime: 0,
      }),
    setoran: (karyawanId: string) =>
      queryClient.fetchQuery({
        queryKey: gajianKeys.jahitSetoran(karyawanId),
        queryFn: () => fetchJahitSetoran(karyawanId),
        staleTime: 0,
      }),
    card: fetchJahitCardById,
  };
}
export function useSaveJahitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs<JahitPayload>) => saveJahit(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeleteJahitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteJahit(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useLookupJahitCardMutation() {
  return useMutation({ mutationFn: fetchJahitCardById });
}

export function useJahitSetoranQueries(karyawanIds: string[]) {
  return useQueries({
    queries: karyawanIds.map((id) => ({
      queryKey: gajianKeys.jahitSetoran(id),
      queryFn: () => fetchJahitSetoran(id),
      staleTime: 0,
    })),
  });
}

export function useFinishingQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.finishing(gajianId),
    queryFn: () => fetchFinishing(gajianId!),
    enabled: !!gajianId,
  });
}
export function useUnpaidFinishingQuery(gajianId: string, alsoKodes: string[], enabled: boolean) {
  return useQuery({
    queryKey: gajianKeys.unpaidFinishing(gajianId, alsoKodes),
    queryFn: () => fetchUnpaidFinishing(gajianId, alsoKodes),
    enabled,
    staleTime: 0,
  });
}
export function useFinishingStatusQuery(kode: string) {
  return useQuery({
    queryKey: gajianKeys.finishingStatus(kode),
    queryFn: async () => (await fetchFinishingStatus([kode]))[0] ?? null,
    enabled: !!kode,
    staleTime: 0,
  });
}
export function useSaveFinishingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs<FinishingPayload>) => saveFinishing(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeleteFinishingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFinishing(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

/** Always fresh: what is saved is checked against the numbers that were shown. */
export function useFinishingStockQuery(kodes: string[], gajianFinishingId: string | null) {
  return useQuery({
    queryKey: gajianKeys.finishingStock(kodes, gajianFinishingId),
    queryFn: () => fetchFinishingStock(kodes, gajianFinishingId),
    enabled: kodes.length > 0,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
export function useSettleFinishingStockMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settleFinishingStock,
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useSyncKancingHppFromFinishingMutation() {
  return useMutation({ mutationFn: syncKancingHppFromFinishing });
}

export function useQCQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.qc(gajianId),
    queryFn: () => fetchQC(gajianId!),
    enabled: !!gajianId,
  });
}
export function useSaveQCMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs) => saveQC(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeleteQCMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteQC(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useKreatifQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.kreatif(gajianId),
    queryFn: () => fetchKreatif(gajianId!),
    enabled: !!gajianId,
  });
}
export function useSaveKreatifMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs) => saveKreatif(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeleteKreatifMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteKreatif(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function useCmtQuery(gajianId: GajianId) {
  return useQuery({
    queryKey: gajianKeys.cmt(gajianId),
    queryFn: () => fetchCmt(gajianId!),
    enabled: !!gajianId,
  });
}
export function useSaveCmtMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: SaveGajiArgs) => saveCmt(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}
export function useDeleteCmtMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCmt(id),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => invalidateGajian(queryClient),
  });
}

export function usePendingCmtSetoranQuery() {
  return useQuery({ queryKey: gajianKeys.pendingCmtSetoran(), queryFn: fetchPendingCmtSetoran });
}
export function useSyncPendingCmtIntoGajianMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: { gajianId: string; group: PendingCmtGroup }) =>
      syncPendingCmtIntoGajian(args),
    onError: refreshIfLocked(queryClient),
    onSuccess: () => {
      invalidateGajian(queryClient);
      queryClient.invalidateQueries({ queryKey: gajianKeys.pendingCmtSetoran() });
    },
  });
}

export function useProdukListQuery() {
  return useQuery({ queryKey: gajianKeys.produk(), queryFn: fetchProdukList });
}

export function useCmtVendorQuery() {
  return useQuery({ queryKey: gajianKeys.cmtVendor(), queryFn: fetchCmtVendorNames });
}

export function useUpahJahitMapQuery() {
  return useQuery({ queryKey: gajianKeys.upahJahitByKode(), queryFn: fetchUpahJahitByKode });
}

export function useUpahJahitHistoryMapQuery() {
  return useQuery({
    queryKey: gajianKeys.upahJahitHistoryByKode(),
    queryFn: fetchUpahJahitHistoryByKode,
  });
}

export function useKancingHppMapQuery() {
  return useQuery({ queryKey: gajianKeys.kancingHppByKode(), queryFn: fetchKancingHppByKode });
}

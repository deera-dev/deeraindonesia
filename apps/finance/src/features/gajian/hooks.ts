import { useCallback, useMemo, useRef } from "react";
import { useKasbonBelumLunasByKaryawanIds } from "../kasbon/hooks";
import type { KasbonBelumLunas } from "../kasbon/schema";
import { useFinanceConfig } from "../pengaturan/hooks";
import { usePettycashAll } from "../pettycash/hooks";
import { offersFrom } from "./finishingLeft";
import { type JahitCatalog, pcsPerKode } from "./jahitDraft";
import {
  useApplyFinishingStockIntakeMutation,
  useCmtQuery,
  useCmtVendorQuery,
  useCreateGajianPeriodeMutation,
  useDeleteCmtMutation,
  useDeleteFinishingMutation,
  useDeleteGajianPeriodeMutation,
  useDeleteJahitMutation,
  useDeleteKreatifMutation,
  useDeletePotongMutation,
  useDeleteQCMutation,
  useFinalizeGajianMutation,
  useFinishingForRincianQuery,
  useFinishingQuery,
  useFinishingStatusQuery,
  useFreshJahit,
  useGajianDetailQuery,
  useGajianListQuery,
  useGajianTotalsQuery,
  useJahitForRincianQuery,
  useJahitQuery,
  useJahitSetoranQueries,
  useKancingHppMapQuery,
  useKaryawanIdsInGajianQuery,
  useKreatifForRincianQuery,
  useKreatifQuery,
  useLoadFinishingReconciliationMutation,
  useLookupJahitCardMutation,
  usePendingCmtSetoranQuery,
  usePotongForRincianQuery,
  usePotongQuery,
  useProdukListQuery,
  useQCForRincianQuery,
  useQCQuery,
  useRefreshGajian,
  useRefreshJahit,
  useRetryFailedLoads,
  useSaveCmtMutation,
  useSaveFinishingMutation,
  useSaveGajianRequestMutation,
  useSaveJahitMutation,
  useSaveKreatifMutation,
  useSavePotongMutation,
  useSaveQCMutation,
  useSyncKancingHppFromFinishingMutation,
  useSyncPendingCmtIntoGajianMutation,
  useUnlockGajianMutation,
  useUnlockPreviewQuery,
  useUnpaidFinishingQuery,
  useUpahJahitHistoryMapQuery,
  useUpahJahitMapQuery,
} from "./queries";
import type {
  FinishingItem,
  FinishingPayload,
  GajianMinggu,
  GajianRequestPayload,
  GajianTotals,
  JahitPayload,
  KasbonDeduction,
  PendingCmtGroup,
  SaveGajiArgs,
  StockIntakeRow,
  TambahanItem,
} from "./schema";
import { useRingkasanDraftStore } from "./store";
import {
  BELI_GAS_LABEL,
  buildKasbonDeductionsPayload,
  buildPerKaryawanMap,
  buildRequestPayload,
  buildTambahanPayload,
  buildTimProgress,
  calcTotalRequest,
  findTambahanByLabel,
  groupPendingCmtByVendor,
  otherTambahan,
  PERSIAPAN_ATK_LABEL,
  pettycashTerpakaiFromSaldo,
  sumKasbonDeduction,
  sumTambahan,
} from "./utils";

export { useAutosaveTambahan } from "./autosaveTambahan";
export { useJahitTeam } from "./jahitTeam";
export { useFreshJahit, useRefreshGajian, useRefreshJahit, useRetryFailedLoads };

type GajianId = string | undefined;
type SetDraft<T> = (next: T | ((prev: T) => T)) => void;

export function useGajianList() {
  const { data, isLoading } = useGajianListQuery();
  return { gajianList: data ?? [], loading: isLoading };
}

export function useGajianDetail(id: GajianId) {
  const { data, isLoading } = useGajianDetailQuery(id);
  return { gajian: data ?? null, loading: isLoading };
}

export function useCreateGajianPeriode() {
  const { mutateAsync } = useCreateGajianPeriodeMutation();
  return (tanggalSabtu: string) => mutateAsync(tanggalSabtu);
}

export function useDeleteGajianPeriode() {
  const { mutateAsync } = useDeleteGajianPeriodeMutation();
  return (id: string) => mutateAsync(id);
}

export function useSaveGajianRequest() {
  const { mutateAsync } = useSaveGajianRequestMutation();
  return (gajianId: string, payload: GajianRequestPayload) => mutateAsync({ gajianId, payload });
}

export function useGajianTotals(id: GajianId) {
  const { data, isLoading } = useGajianTotalsQuery(id);
  return { totals: data ?? null, loading: isLoading };
}

export function usePettycashTerpakai() {
  const { saldo, loading, rows, loadError } = usePettycashAll();
  const total = useMemo(() => pettycashTerpakaiFromSaldo(saldo), [saldo]);
  return { total, loading, failed: !!loadError && rows.length === 0 };
}

export function useKaryawanIdsInGajian(id: GajianId) {
  const { data } = useKaryawanIdsInGajianQuery(id);
  return data ?? [];
}

export function useKasbonForGajian(gajianId: GajianId) {
  const { data: ids, isError } = useKaryawanIdsInGajianQuery(gajianId);
  const { kasbon, loading, failed } = useKasbonBelumLunasByKaryawanIds(ids);
  return {
    kasbon,
    loading: (!ids && !isError) || loading,
    /** An empty list then means "not known", never "no kasbon". */
    failed: (!ids && isError) || failed,
  };
}

export function useUnlockPreview(gajianId: string) {
  const { data, error, isFetching, refetch } = useUnlockPreviewQuery(gajianId);
  return { preview: data ?? null, error, loading: isFetching, reload: refetch };
}

export function useUnlockGajian() {
  const { mutateAsync } = useUnlockGajianMutation();
  return (gajianId: string) => mutateAsync(gajianId);
}

export function useFinalizeGajian() {
  const { mutateAsync: finalize } = useFinalizeGajianMutation();

  return async (
    gajian: Pick<GajianMinggu, "id" | "tanggal_sabtu">,
    {
      totals,
      pettycash,
      tambahan,
      kasbonDeductions,
      totalRequest,
    }: {
      totals: GajianTotals;
      pettycash: number;
      tambahan: TambahanItem[];
      kasbon: KasbonBelumLunas[];
      kasbonDeductions: KasbonDeduction[];
      totalRequest: number;
    },
  ) => {
    await finalize({
      gajianId: gajian.id,
      payload: { totals, pettycash, tambahan, kasbonDeductions, totalRequest },
    });
  };
}

export function usePerKaryawanRincian(gajianId: GajianId) {
  const { config: cfg } = useFinanceConfig();
  const { data: potong, isLoading: lp } = usePotongForRincianQuery(gajianId);
  const { data: jahit, isLoading: lj } = useJahitForRincianQuery(gajianId);
  const { data: qc, isLoading: lq } = useQCForRincianQuery(gajianId);
  const { data: kreatif, isLoading: lk } = useKreatifForRincianQuery(gajianId);
  const { data: finishing, isLoading: lf } = useFinishingForRincianQuery(gajianId);

  const perKaryawan = useMemo(
    () =>
      buildPerKaryawanMap({
        potong: potong ?? [],
        jahit: jahit ?? [],
        qc: qc ?? [],
        kreatif: kreatif ?? [],
        finishing: finishing ?? [],
        cfg,
      }),
    [potong, jahit, qc, kreatif, finishing, cfg],
  );

  return { perKaryawan, loading: lp || lj || lq || lk || lf };
}

export function usePotong(gajianId: GajianId) {
  const { data, isLoading } = usePotongQuery(gajianId);
  return { rows: data ?? [], loading: isLoading };
}
export function useSavePotong() {
  const { mutateAsync } = useSavePotongMutation();
  return (args: SaveGajiArgs) => mutateAsync(args);
}
export function useDeletePotong() {
  const { mutateAsync } = useDeletePotongMutation();
  return (id: string) => mutateAsync(id);
}

export function useJahit(gajianId: GajianId) {
  const { data, isLoading, isError } = useJahitQuery(gajianId);
  return { rows: data ?? [], loading: isLoading, failed: isError };
}
export function useSaveJahit() {
  const { mutateAsync } = useSaveJahitMutation();
  return (args: SaveGajiArgs<JahitPayload>) => mutateAsync(args);
}
export function useDeleteJahit() {
  const { mutateAsync } = useDeleteJahitMutation();
  return (id: string) => mutateAsync(id);
}
export function useLookupJahitCard() {
  const { mutateAsync, isPending } = useLookupJahitCardMutation();
  return { lookup: mutateAsync, looking: isPending };
}

export function useJahitSetoranTim(karyawanIds: string[]) {
  const results = useJahitSetoranQueries(karyawanIds);
  return {
    byKaryawan: Object.fromEntries(karyawanIds.map((id, i) => [id, results[i]?.data ?? []])),
    loading: results.some((r) => r.isLoading),
    failedIds: karyawanIds.filter((_, i) => results[i]?.isError),
    retry: () => {
      for (const r of results) if (r.isError) void r.refetch();
    },
  };
}

export function useFinishing(gajianId: GajianId) {
  const { data, isLoading } = useFinishingQuery(gajianId);
  return { record: data ?? null, loading: isLoading };
}

/** Codes whose finishing is not fully paid yet, plus the sewn and saved ones of this week. */
export function useUnpaidFinishing(gajianId: string, savedKodes: string[]) {
  const { rows, loading: loadingJahit } = useJahit(gajianId);
  const sewn = pcsPerKode(rows);
  const also = [...new Set([...sewn.map((s) => s.kode), ...savedKodes])];
  const { data, isLoading, isError, refetch } = useUnpaidFinishingQuery(
    gajianId,
    also,
    !loadingJahit,
  );
  return {
    /** When the records can't be read, this week's sewing still helps. */
    offers: data ? offersFrom(data, sewn, savedKodes) : isError ? sewn : [],
    statuses: data ?? [],
    loading: loadingJahit || isLoading,
    failed: isError,
    retry: () => void refetch(),
  };
}

export function useFinishingStatus(kode: string) {
  const { data, isLoading, isError } = useFinishingStatusQuery(kode);
  return { status: data ?? null, loading: isLoading, failed: isError };
}

export function useSaveFinishing() {
  const { mutateAsync } = useSaveFinishingMutation();
  const { mutateAsync: syncKancingHpp } = useSyncKancingHppFromFinishingMutation();
  return async (args: SaveGajiArgs<FinishingPayload>) => {
    const id = await mutateAsync(args);
    try {
      await syncKancingHpp(args?.payload?.items ?? []);
    } catch (err) {
      console.warn("Sinkron Kancing HPP dari Finishing gagal (diabaikan):", err);
    }
    return id;
  };
}
export function useDeleteFinishing() {
  const { mutateAsync } = useDeleteFinishingMutation();
  return (id: string) => mutateAsync(id);
}

export function useLoadFinishingReconciliation() {
  const { mutateAsync } = useLoadFinishingReconciliationMutation();
  return (items: FinishingItem[] | null | undefined, gajianFinishingId?: string | null) =>
    mutateAsync({ items, gajianFinishingId });
}
export function useApplyFinishingStockIntake() {
  const { mutateAsync, isPending } = useApplyFinishingStockIntakeMutation();
  return {
    apply: (params: {
      rows: StockIntakeRow[] | null | undefined;
      gajianFinishingId?: string | null;
      userEmail?: string | null;
      userName?: string | null;
    }): ReturnType<typeof mutateAsync> => mutateAsync(params),
    applying: isPending,
  };
}

export function useQC(gajianId: GajianId) {
  const { data, isLoading, isError } = useQCQuery(gajianId);
  return { rows: data ?? [], loading: isLoading, failed: isError };
}
export function useSaveQC() {
  const { mutateAsync } = useSaveQCMutation();
  return (args: SaveGajiArgs) => mutateAsync(args);
}
export function useDeleteQC() {
  const { mutateAsync } = useDeleteQCMutation();
  return (id: string) => mutateAsync(id);
}

export function useKreatif(gajianId: GajianId) {
  const { data, isLoading } = useKreatifQuery(gajianId);
  return { rows: data ?? [], loading: isLoading };
}
export function useSaveKreatif() {
  const { mutateAsync } = useSaveKreatifMutation();
  return (args: SaveGajiArgs) => mutateAsync(args);
}
export function useDeleteKreatif() {
  const { mutateAsync } = useDeleteKreatifMutation();
  return (id: string) => mutateAsync(id);
}

export function useCmt(gajianId: GajianId) {
  const { data, isLoading } = useCmtQuery(gajianId);
  return { rows: data ?? [], loading: isLoading };
}
export function useSaveCmt() {
  const { mutateAsync } = useSaveCmtMutation();
  return (args: SaveGajiArgs) => mutateAsync(args);
}
export function useDeleteCmt() {
  const { mutateAsync } = useDeleteCmtMutation();
  return (id: string) => mutateAsync(id);
}

export function usePendingCmtSetoran() {
  const { data, isLoading } = usePendingCmtSetoranQuery();
  const groups = useMemo(
    () => groupPendingCmtByVendor(data?.jahitRows ?? [], data?.fullRows ?? []),
    [data],
  );
  return { groups, loading: isLoading };
}
export function useSyncPendingCmtIntoGajian() {
  const { mutateAsync, isPending } = useSyncPendingCmtIntoGajianMutation();
  return {
    syncPendingCmt: (args: { gajianId: string; group: PendingCmtGroup }) => mutateAsync(args),
    syncing: isPending,
  };
}

export function useProdukList() {
  const { data, isLoading } = useProdukListQuery();
  return { produkList: data ?? [], loading: isLoading };
}

export function useCmtVendorList() {
  const { data, isLoading } = useCmtVendorQuery();
  return { vendorList: data ?? [], loading: isLoading };
}

export function useUpahJahitMap() {
  const { data, isLoading } = useUpahJahitMapQuery();
  return { upahJahitByKode: data ?? {}, loading: isLoading };
}

export function useUpahJahitHistoryMap() {
  const { data, isLoading } = useUpahJahitHistoryMapQuery();
  return { upahHistoryByKode: data ?? {}, loading: isLoading };
}

/** What typed cards are filled in from. */
export function useJahitCatalog(): JahitCatalog {
  const { produkList } = useProdukList();
  const { upahJahitByKode } = useUpahJahitMap();
  const { upahHistoryByKode } = useUpahJahitHistoryMap();
  return { produkList, history: upahHistoryByKode, batch: upahJahitByKode };
}

export function useKancingHppMap() {
  const { data } = useKancingHppMapQuery();
  return { kancingHppByKode: data ?? {} };
}

export function useRingkasanDraftField<T>(
  gajianId: string,
  key: string,
  initial: T,
): [T, SetDraft<T>] {
  const stored = useRingkasanDraftStore((s) => s.drafts[gajianId]?.[key]) as T | undefined;
  const initialRef = useRef(initial);
  initialRef.current = initial;
  const value = stored === undefined ? initial : stored;
  const setValue = useCallback<SetDraft<T>>(
    (next) => {
      const st = useRingkasanDraftStore.getState();
      const cur = st.drafts[gajianId]?.[key] as T | undefined;
      const base = cur === undefined ? initialRef.current : cur;
      st.setField(
        gajianId,
        key,
        typeof next === "function" ? (next as (prev: T) => T)(base) : next,
      );
    },
    [gajianId, key],
  );
  return [value, setValue];
}

export function useRingkasanDraftMeta(gajianId: string) {
  const hasDraft = useRingkasanDraftStore(
    (s) => !!s.drafts[gajianId] && Object.keys(s.drafts[gajianId] ?? {}).length > 0,
  );
  const clearDraft = useCallback(
    () => useRingkasanDraftStore.getState().clear(gajianId),
    [gajianId],
  );
  const draftSnapshot = useCallback(
    () => useRingkasanDraftStore.getState().drafts[gajianId],
    [gajianId],
  );
  const clearDraftIfUnchanged = useCallback(
    (snapshot: unknown) => {
      const st = useRingkasanDraftStore.getState();
      const unchanged = st.drafts[gajianId] === snapshot;
      if (unchanged) st.clear(gajianId);
      return unchanged;
    },
    [gajianId],
  );
  return { hasDraft, clearDraft, draftSnapshot, clearDraftIfUnchanged };
}

export function useRingkasanValues(gajianId: string, gajian: GajianMinggu) {
  const isFinal = gajian.status === "final";
  const { totals, loading: loadingTotals } = useGajianTotals(gajianId);
  const { kasbon, loading: loadingKasbon, failed: kasbonFailed } = useKasbonForGajian(gajianId);
  const {
    total: pettycashTerpakai,
    loading: loadingPettycashTerpakai,
    failed: pettycashFailed,
  } = usePettycashTerpakai();
  const tersimpan = gajian.tambahan ?? [];
  const savedGas = !!findTambahanByLabel(tersimpan, BELI_GAS_LABEL);
  const savedDeds = Object.fromEntries(
    (gajian.kasbon_deductions ?? []).map((d) => [d.kasbon_id, String(d.jumlah)]),
  );

  const [pettycashEnabled, setPettycashEnabled] = useRingkasanDraftField(
    gajianId,
    "pettycashEnabled",
    true,
  );
  const [tambahan, setTambahan] = useRingkasanDraftField<TambahanItem[]>(
    gajianId,
    "tambahan",
    otherTambahan(tersimpan),
  );
  const [beliGasEnabled, setBeliGasEnabled] = useRingkasanDraftField(
    gajianId,
    "beliGasEnabled",
    savedGas,
  );
  const [atkInput, setAtkInput] = useRingkasanDraftField<string>(gajianId, "atkInput", "");
  const [kasbonDeds, setKasbonDeds] = useRingkasanDraftField<Record<string, string>>(
    gajianId,
    "kasbonDeds",
    savedDeds,
  );
  const { hasDraft, clearDraft, draftSnapshot, clearDraftIfUnchanged } =
    useRingkasanDraftMeta(gajianId);

  const pettycash = pettycashEnabled ? pettycashTerpakai : 0;
  const atkPrevJumlah = findTambahanByLabel(tersimpan, PERSIAPAN_ATK_LABEL)?.jumlah ?? 0;
  const atkJumlah = atkInput !== "" ? Number(atkInput) || 0 : atkPrevJumlah;
  const fullTambahan = buildTambahanPayload({ otherItems: tambahan, beliGasEnabled, atkJumlah });

  const totalGaji = isFinal ? (gajian.total_gaji ?? 0) : (totals?.gaji ?? 0);
  const sTambahan = sumTambahan(fullTambahan);
  const sKasbonDed = sumKasbonDeduction(kasbon, kasbonDeds);
  const totalRequest = isFinal
    ? (gajian.total_request ?? 0)
    : calcTotalRequest({ totalGaji, pettycash, tambahan: fullTambahan, kasbon, kasbonDeds });
  const shareKasbonDeds = isFinal
    ? (gajian.kasbon_deductions ?? [])
    : buildKasbonDeductionsPayload(kasbon, kasbonDeds);

  const loadFailed =
    !isFinal && (kasbonFailed || pettycashFailed || (!loadingTotals && totals === null));

  return {
    isFinal,
    totals,
    loadingTotals,
    /** Everything the weekly total needs is known. Without it nothing may be saved or locked. */
    ready: !loadFailed && !!totals && !loadingTotals && !loadingPettycashTerpakai && !loadingKasbon,
    loadFailed,
    /** What is on the server; without a draft the screen shows exactly this. */
    savedRequest: buildRequestPayload({
      totalGaji,
      pettycash: pettycashTerpakai,
      tambahan: buildTambahanPayload({
        otherItems: otherTambahan(tersimpan),
        beliGasEnabled: savedGas,
        atkJumlah: atkPrevJumlah,
      }),
      kasbon,
      kasbonDeds: savedDeds,
    }),
    request: buildRequestPayload({
      totalGaji,
      pettycash,
      tambahan: fullTambahan,
      kasbon,
      kasbonDeds,
    }),
    kasbon,
    pettycashTerpakai,
    loadingPettycashTerpakai,
    pettycashEnabled,
    setPettycashEnabled,
    pettycash,
    tambahan,
    setTambahan,
    beliGasEnabled,
    setBeliGasEnabled,
    atkInput,
    setAtkInput,
    atkPrevJumlah,
    atkJumlah,
    kasbonDeds,
    setKasbonDeds,
    fullTambahan,
    totalGaji,
    sTambahan,
    sKasbonDed,
    totalRequest,
    shareKasbonDeds,
    hasDraft,
    clearDraft,
    draftSnapshot,
    clearDraftIfUnchanged,
  };
}

export type RingkasanValues = ReturnType<typeof useRingkasanValues>;

export function useGajianTimProgress(gajianId: GajianId) {
  const potong = usePotong(gajianId);
  const jahit = useJahit(gajianId);
  const finishing = useFinishing(gajianId);
  const qc = useQC(gajianId);
  const kreatif = useKreatif(gajianId);
  const cmt = useCmt(gajianId);
  const { totals, loading: totalsLoading } = useGajianTotals(gajianId);
  const loading =
    potong.loading ||
    jahit.loading ||
    finishing.loading ||
    qc.loading ||
    kreatif.loading ||
    cmt.loading ||
    totalsLoading;
  const tim = useMemo(
    () =>
      buildTimProgress({
        potong: potong.rows,
        jahit: jahit.rows,
        finishing: finishing.record,
        qc: qc.rows,
        kreatif: kreatif.rows,
        cmt: cmt.rows,
        totals,
      }),
    [potong.rows, jahit.rows, finishing.record, qc.rows, kreatif.rows, cmt.rows, totals],
  );
  return { tim, loading };
}

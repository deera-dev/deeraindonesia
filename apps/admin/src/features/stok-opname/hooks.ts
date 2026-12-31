import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { useMemo } from "react";
import {
  useBukuPotonganQuery,
  useCheckStokSemuaMutation,
  useCycleCountCheckedQuery,
  useCycleCountKategoriQuery,
  useJahitDikerjakanQuery,
  useMarkStokOpnameCountedMutation,
  useNewPiecesQuery,
  usePlanOpnameOverflowMutation,
  useRefreshNewPieces,
  useResetStokOpnameCountedMutation,
  useSaveStokOpnameMutation,
  useStokOpnameCountedQuery,
  useStokOpnameCountedRealtime,
  useStokWarnaAllQuery,
} from "./queries";
import type { BukuPotonganData } from "./schema";
import { useStokOpnameSessionStore } from "./store";
import { computeDueList, countedRowsToMap } from "./utils";

export function useStokWarnaAll() {
  const { data, isLoading } = useStokWarnaAllQuery();
  return { stokRows: data ?? [], loading: isLoading };
}

export function useNewPieces() {
  const { data } = useNewPiecesQuery();
  return { newPieces: data ?? [], refresh: useRefreshNewPieces() };
}

export function useJahitDikerjakan() {
  const { data, isLoading } = useJahitDikerjakanQuery();
  return { rows: data ?? [], loading: isLoading };
}

export function useSaveStokOpname() {
  const { mutateAsync } = useSaveStokOpnameMutation();
  return (vars: Parameters<typeof mutateAsync>[0]) => mutateAsync(vars);
}

export function usePlanOpnameOverflow() {
  const { mutateAsync } = usePlanOpnameOverflowMutation();
  return (vars: Parameters<typeof mutateAsync>[0]) => mutateAsync(vars);
}

export function useCheckStokSemua() {
  const { mutateAsync } = useCheckStokSemuaMutation();
  return (vars: Parameters<typeof mutateAsync>[0]) => mutateAsync(vars);
}

const EMPTY_BUKU: BukuPotonganData = { rows: {}, sizes: {}, kodes: {} };
export function useBukuPotonganInfo(): BukuPotonganData {
  const { data } = useBukuPotonganQuery();
  return data ?? EMPTY_BUKU;
}

export function useCycleCountDueList({
  products,
  loc,
}: {
  products: Array<{ kode: string }> | null | undefined;
  loc: string;
}) {
  const { data: checkedRows, isLoading: loadingChecked } = useCycleCountCheckedQuery();
  const { data: kategoriMap, isLoading: loadingKategori } = useCycleCountKategoriQuery();
  const dueList = useMemo(
    () =>
      computeDueList({
        products,
        kategoriMap: kategoriMap ?? {},
        checkedRows: checkedRows ?? [],
        loc,
      }),
    [products, kategoriMap, checkedRows, loc],
  );
  return { dueList, loading: loadingChecked || loadingKategori };
}

export function useStokOpnameSession() {
  const loc = useStokOpnameSessionStore((s) => s.loc);
  const guideDismissed = useStokOpnameSessionStore((s) => s.guideDismissed);
  const setLoc = useStokOpnameSessionStore((s) => s.setLoc);
  const dismissGuide = useStokOpnameSessionStore((s) => s.dismissGuide);

  const { user } = useAuth();
  useStokOpnameCountedRealtime();
  const { data: countedRows } = useStokOpnameCountedQuery();
  const counted = useMemo(() => countedRowsToMap(countedRows), [countedRows]);
  const markMutation = useMarkStokOpnameCountedMutation();
  const resetMutation = useResetStokOpnameCountedMutation();

  function markCounted(location: string, kode: string, selisih?: number | null) {
    return markMutation.mutateAsync({
      location,
      kode,
      selisih,
      email: user?.email,
      name: displayName(user),
    });
  }
  function resetCounted(location: string) {
    return resetMutation.mutateAsync(location);
  }

  return { loc, counted, guideDismissed, setLoc, markCounted, resetCounted, dismissGuide };
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { jahitCardsKeys } from "../produksi-jahit/queries";
import {
  batalKirimCmtJahit,
  createCmtFullKirim,
  createCmtKasbon,
  createKirimCmtJahit,
  createSetoranFull,
  deleteCmtFullKirim,
  deleteCmtKasbon,
  fetchAvailablePotonganByKode,
  fetchCmtFullKirim,
  fetchCmtJahitKirim,
  fetchCmtKasbon,
  fetchCmtSetoranFull,
  fetchCmtVendors,
  fetchGajiCmtFinalizedIds,
  saveCmtVendor,
  setorKirimCmtJahit,
  tandaiCmtJahitDibayarLangsung,
  updateHargaUpahKirim,
  updateKirimCmtJahit,
  updateQtyKirimCmtJahitRows,
} from "./api";

export const cmtJahitKirimKeys = { all: ["cmt-jahit-kirim"] };
export const cmtSetoranFullKeys = { all: ["cmt-setoran-full"] };
export const cmtFullKirimKeys = { all: ["cmt-full-kirim"] };
export const cmtKasbonKeys = { all: ["cmt-kasbon"] };
export const gajiCmtFinalizedKeys = { all: ["cmt-gaji-cmt-finalized"] };
export const cmtVendorKeys = { all: ["cmt-vendor"] };

export function useCmtJahitKirimQuery() {
  return useQuery({ queryKey: cmtJahitKirimKeys.all, queryFn: fetchCmtJahitKirim });
}

export function useAvailablePotonganMutation() {
  return useMutation({ mutationFn: fetchAvailablePotonganByKode });
}

export function useCreateKirimCmtJahitMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createKirimCmtJahit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
      qc.invalidateQueries({ queryKey: jahitCardsKeys.all });
    },
  });
}

export function useSetorKirimCmtJahitMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: setorKirimCmtJahit,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all }),
  });
}

export function useBatalKirimCmtJahitMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: batalKirimCmtJahit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
      qc.invalidateQueries({ queryKey: jahitCardsKeys.all });
    },
  });
}

export function useUpdateHargaUpahKirimMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateHargaUpahKirim,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all }),
  });
}

export function useUpdateQtyKirimCmtJahitMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateQtyKirimCmtJahitRows,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all }),
  });
}

export function useCmtSetoranFullQuery() {
  return useQuery({ queryKey: cmtSetoranFullKeys.all, queryFn: fetchCmtSetoranFull });
}

export function useCreateSetoranFullMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSetoranFull,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtSetoranFullKeys.all }),
  });
}

export function useCmtFullKirimQuery() {
  return useQuery({ queryKey: cmtFullKirimKeys.all, queryFn: fetchCmtFullKirim });
}

export function useCreateCmtFullKirimMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCmtFullKirim,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtFullKirimKeys.all }),
  });
}

export function useDeleteCmtFullKirimMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCmtFullKirim,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtFullKirimKeys.all }),
  });
}

export function useCmtKasbonQuery() {
  return useQuery({ queryKey: cmtKasbonKeys.all, queryFn: fetchCmtKasbon });
}

export function useCreateCmtKasbonMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCmtKasbon,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtKasbonKeys.all }),
  });
}

export function useDeleteCmtKasbonMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCmtKasbon,
    onSuccess: () => qc.invalidateQueries({ queryKey: cmtKasbonKeys.all }),
  });
}

export function useGajiCmtFinalizedQuery() {
  return useQuery({ queryKey: gajiCmtFinalizedKeys.all, queryFn: fetchGajiCmtFinalizedIds });
}

export function useTandaiCmtJahitDibayarLangsungMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tandaiCmtJahitDibayarLangsung,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
      qc.invalidateQueries({ queryKey: cmtKasbonKeys.all });
    },
  });
}

export function useCmtVendorsQuery() {
  return useQuery({ queryKey: cmtVendorKeys.all, queryFn: fetchCmtVendors });
}

export function useSaveCmtVendorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: saveCmtVendor,
    onSettled: () => qc.invalidateQueries({ queryKey: cmtVendorKeys.all }),
  });
}

export function useUpdateKirimCmtJahitMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateKirimCmtJahit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
      qc.invalidateQueries({ queryKey: cmtVendorKeys.all });
    },
  });
}

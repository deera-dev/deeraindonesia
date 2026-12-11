import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createBatches, deleteBatchAndProduct, fetchBatches, fetchKaryawanPotong, resyncBahanDipakai, updateBatch } from "./api";
import { jahitCardsKeys } from "../produksi-jahit/queries";
import { cmtJahitKirimKeys } from "../cmt/queries";

export const produksiRecordKeys = {
  batches: ["produksi-record", "batches"],
  karyawanPotong: ["produksi-record", "karyawan-potong"],
};

export function useBatchesQuery() {
  return useQuery({
    queryKey: produksiRecordKeys.batches,
    queryFn: fetchBatches,
  });
}

export function useKaryawanPotongQuery() {
  return useQuery({
    queryKey: produksiRecordKeys.karyawanPotong,
    queryFn: fetchKaryawanPotong,
  });
}

export function useCreateBatchesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entries, shared }) => createBatches(entries, shared),
    onSuccess: () => qc.invalidateQueries({ queryKey: produksiRecordKeys.batches }),
  });
}

export function useUpdateBatchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, extraEntries, shared }) => updateBatch(payload, extraEntries, shared),
    // REVISI (Desember 2026) — updateBatch() ikut menyamakan qty jahit_cards
    // & (kalau sudah tertaut) qty kirim CMT Jahit ke angka produksi terbaru
    // (lihat createJahitCardsForBatch di produksi-jahit/api.js), jadi tab
    // Produksi > Jahit & Produksi > CMT ikut diinvalidate supaya langsung
    // kelihatan terbaru tanpa admin perlu refresh manual.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: produksiRecordKeys.batches });
      qc.invalidateQueries({ queryKey: jahitCardsKeys.all });
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
    },
  });
}

export function useDeleteBatchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batch) => deleteBatchAndProduct(batch),
    onSuccess: () => qc.invalidateQueries({ queryKey: produksiRecordKeys.batches }),
  });
}

export function useResyncBahanDipakaiMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batch) => resyncBahanDipakai(batch),
    onSuccess: () => qc.invalidateQueries({ queryKey: produksiRecordKeys.batches }),
  });
}

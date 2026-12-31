import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cmtJahitKirimKeys } from "../cmt/queries";
import { produkKeys } from "../produk/queries";
import { jahitCardsKeys } from "../produksi-jahit/queries";
import {
  createBatches,
  deleteBatchAndProduct,
  fetchBatches,
  fetchKaryawanPotong,
  resyncBahanDipakai,
  updateBatch,
} from "./api";
import type {
  BatchEntryInput,
  ProduksiBatch,
  SharedBatchFields,
  UpdateBatchPayload,
} from "./schema";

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

/** Saving, changing or deleting a batch also moves its pieces in and out of Gudang. */
function refreshStock(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: produkKeys.stokMap });
  qc.invalidateQueries({ queryKey: ["produk", "stok-warna"] });
  qc.invalidateQueries({ queryKey: ["stok-opname"] });
}

export function useCreateBatchesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entries, shared }: { entries: BatchEntryInput[]; shared: SharedBatchFields }) =>
      createBatches(entries, shared),
    // Also after an error: some codes may be saved already.
    onSettled: () => {
      qc.invalidateQueries({ queryKey: produksiRecordKeys.batches });
      refreshStock(qc);
    },
  });
}

export function useUpdateBatchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      extraEntries,
      shared,
    }: {
      payload: UpdateBatchPayload;
      extraEntries?: BatchEntryInput[] | null;
      shared?: SharedBatchFields;
    }) => updateBatch(payload, extraEntries, shared),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: produksiRecordKeys.batches });
      qc.invalidateQueries({ queryKey: jahitCardsKeys.all });
      qc.invalidateQueries({ queryKey: cmtJahitKirimKeys.all });
      refreshStock(qc);
    },
  });
}

export function useDeleteBatchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batch: ProduksiBatch) => deleteBatchAndProduct(batch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: produksiRecordKeys.batches });
      refreshStock(qc);
    },
  });
}

export function useResyncBahanDipakaiMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batch: ProduksiBatch) => resyncBahanDipakai(batch),
    onSuccess: () => qc.invalidateQueries({ queryKey: produksiRecordKeys.batches }),
  });
}

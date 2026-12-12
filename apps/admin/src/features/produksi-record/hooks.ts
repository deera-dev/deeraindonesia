export { fetchHppTemplate } from "./api";

import { fetchHppTemplate } from "./api";
import {
  useBatchesQuery,
  useCreateBatchesMutation,
  useDeleteBatchMutation,
  useKaryawanPotongQuery,
  useResyncBahanDipakaiMutation,
  useUpdateBatchMutation,
} from "./queries";
import type { BatchEntryInput, BatchFilter, SharedBatchFields, UpdateBatchPayload } from "./schema";
import { DEFAULT_BATCH_FILTER, useBatchFilterStore } from "./store";

export function useBatches() {
  const { data, isLoading } = useBatchesQuery();
  return { batches: data ?? [], loading: isLoading };
}

export function useKaryawanPotong() {
  const { data, isLoading } = useKaryawanPotongQuery();
  return { karyawanList: data ?? [], loading: isLoading };
}

export function useCreateBatches() {
  const { mutateAsync } = useCreateBatchesMutation();
  return (entries: BatchEntryInput[], shared: SharedBatchFields) =>
    mutateAsync({ entries, shared });
}

export function useUpdateBatch() {
  const { mutateAsync } = useUpdateBatchMutation();
  return (
    payload: UpdateBatchPayload,
    extraEntries?: BatchEntryInput[] | null,
    shared?: SharedBatchFields,
  ) => mutateAsync({ payload, extraEntries, shared });
}

export function useDeleteBatch() {
  const { mutateAsync } = useDeleteBatchMutation();
  return (batch: Parameters<typeof mutateAsync>[0]) => mutateAsync(batch);
}

export function useResyncBahanDipakai() {
  const { mutateAsync } = useResyncBahanDipakaiMutation();
  return (batch: Parameters<typeof mutateAsync>[0]) => mutateAsync(batch);
}

export async function lookupHppTemplate(kode: string | null | undefined) {
  return fetchHppTemplate(kode);
}

export function useBatchFilter() {
  const applied = useBatchFilterStore((s) => s.applied);
  const draft = useBatchFilterStore((s) => s.draft);
  const isModalOpen = useBatchFilterStore((s) => s.isModalOpen);
  const openModal = useBatchFilterStore((s) => s.openModal);
  const closeModal = useBatchFilterStore((s) => s.closeModal);
  const setDraft = useBatchFilterStore((s) => s.setDraft);
  const applyDraft = useBatchFilterStore((s) => s.applyDraft);
  const resetAll = useBatchFilterStore((s) => s.resetAll);

  const hasActiveFilter = (Object.keys(DEFAULT_BATCH_FILTER) as Array<keyof BatchFilter>).some(
    (key) => applied[key] !== DEFAULT_BATCH_FILTER[key],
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

import {
  useBahanOptionsQuery,
  useDeleteHppTemplateMutation,
  useHppConfigQuery,
  useHppConfigRowsQuery,
  useHppTemplatesQuery,
  useSaveHppConfigMutation,
  useSaveHppTemplatesMutation,
} from "./queries";
import type { HppFilter } from "./schema";
import { DEFAULT_HPP_FILTER, useHppTemplateFilterStore } from "./store";

export function useHppTemplates() {
  const { data, isLoading } = useHppTemplatesQuery();
  return { templates: data ?? [], loading: isLoading };
}

export function useHppConfig() {
  const { data } = useHppConfigQuery();
  return data ?? {};
}

export function useHppConfigRows() {
  const { data, isLoading, isError, refetch } = useHppConfigRowsQuery();
  return { rows: data ?? [], loading: isLoading, error: isError, refetch };
}

export function useBahanOptions() {
  const { data } = useBahanOptionsQuery();
  return data ?? [];
}

export function useSaveHppTemplates() {
  const { mutateAsync } = useSaveHppTemplatesMutation();
  return (payloads: Parameters<typeof mutateAsync>[0]) => mutateAsync(payloads);
}

export function useDeleteHppTemplate() {
  const { mutateAsync } = useDeleteHppTemplateMutation();
  return (target: Parameters<typeof mutateAsync>[0]) => mutateAsync(target);
}

export function useSaveHppConfig() {
  const { mutateAsync } = useSaveHppConfigMutation();
  return (key: string, nilai: number) => mutateAsync({ key, nilai });
}

export function useHppTemplateFilter() {
  const applied = useHppTemplateFilterStore((s) => s.applied);
  const draft = useHppTemplateFilterStore((s) => s.draft);
  const isModalOpen = useHppTemplateFilterStore((s) => s.isModalOpen);
  const openModal = useHppTemplateFilterStore((s) => s.openModal);
  const closeModal = useHppTemplateFilterStore((s) => s.closeModal);
  const setDraft = useHppTemplateFilterStore((s) => s.setDraft);
  const applyDraft = useHppTemplateFilterStore((s) => s.applyDraft);
  const patchApplied = useHppTemplateFilterStore((s) => s.patchApplied);
  const resetAll = useHppTemplateFilterStore((s) => s.resetAll);

  const hasActiveFilter = (Object.keys(DEFAULT_HPP_FILTER) as Array<keyof HppFilter>).some(
    (key) => applied[key] !== DEFAULT_HPP_FILTER[key],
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

export { type HppFormStart, type HppFormState, useHppForm } from "./useHppForm";

import { useProducts } from "@deera/shared/features/products/hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGenerateProgress } from "../generate/hooks";
import {
  useAddSeriMutation,
  useCreateCollageMutation,
  useDeleteGenerationMutation,
  useEnsureProductSetMutation,
  useFinishLineupMutation,
  useGenerationSetQuery,
  useGenerationSetsQuery,
  usePreviousPhotosQuery,
  useProductColorsQuery,
  useProductPhotosQuery,
  usePublishSetMutation,
  useRegenerateMutation,
  useRestorePhotoMutation,
  useStartLineupMutation,
  useTransferSetMutation,
  useTransferTargetsQuery,
  useUngeneratedProductsQuery,
} from "./queries";
import type { GenerationSet, LineupStartInput } from "./schema";
import {
  isRunning,
  LINEUP_POLL_MS,
  lineupDraft,
  savedColorPhotos,
  sizeText,
  withPrevious,
} from "./utils";

export function useGenerationSets(search: string, page: number) {
  const { data, isLoading, isFetching, error } = useGenerationSetsQuery(search, page);
  return {
    sets: data?.sets ?? [],
    total: data?.total ?? 0,
    loading: isLoading,
    fetching: isFetching,
    error,
  };
}

export function useGenerationSet(id: string) {
  const { data, isLoading, error } = useGenerationSetQuery(id);
  // Reading the set doesn't move it. This does, like the progress page.
  useGenerateProgress(data && isRunning(data.status) ? id : null);
  const { data: previous } = usePreviousPhotosQuery(id, !!data && !isRunning(data.status));
  const set = useMemo(() => (data ? withPrevious(data, previous ?? []) : null), [data, previous]);
  return { set, loading: isLoading, error };
}

export function usePublishSet() {
  const m = usePublishSetMutation();
  return { publish: m.mutateAsync, publishing: m.isPending };
}

export function useDeleteGeneration() {
  const m = useDeleteGenerationMutation();
  return { deleteGeneration: m.mutateAsync, deletingId: m.isPending ? m.variables : null };
}

export function useTransferSet() {
  const m = useTransferSetMutation();
  return { transfer: m.mutateAsync, transferring: m.isPending };
}

export function useAddSeri() {
  const m = useAddSeriMutation();
  return { addSeri: m.mutateAsync, adding: m.isPending };
}

export function useRegenerate() {
  const m = useRegenerateMutation();
  return { regenerate: m.mutateAsync, regenerating: m.isPending };
}

export function useRestorePhoto() {
  const m = useRestorePhotoMutation();
  return { restore: m.mutateAsync, restoring: m.isPending };
}

export function useCreateCollage() {
  const m = useCreateCollageMutation();
  return { createCollage: m.mutateAsync, creating: m.isPending };
}

export function useProductPhotos(kode: string | null) {
  const { data, isLoading } = useProductPhotosQuery(kode);
  return { photos: kode ? (data ?? []) : [], loading: isLoading };
}

export function useProductColors(kode: string | null) {
  const { data } = useProductColorsQuery(kode);
  return kode ? (data ?? []) : [];
}

export function useProductSizes(kode: string) {
  const { products, loading, error } = useProducts();
  const wanted = kode.trim().toUpperCase();
  const product = products?.find((p) => p.kode.toUpperCase() === wanted);
  return {
    sizes: product ? sizeText(product.variants) : "",
    loading,
    failed: !!error && products === null,
  };
}

/** Colours of the product and the photos of them that already exist, to start a lineup with. */
export function useLineupColors(set: GenerationSet) {
  const { products, loading } = useProducts();
  const product = products?.find((p) => p.kode === set.product_kode);
  const productColors = product?.warna ?? [];
  const photos = savedColorPhotos(set, product?.warna_images);
  return {
    saved: lineupDraft(set, productColors, photos),
    productColors,
    photoOf: (warna: string) => photos.get(warna.trim().toUpperCase()) ?? null,
    loading: !!set.product_kode && loading,
  };
}

export function useUngeneratedProducts() {
  const { data, error } = useUngeneratedProductsQuery();
  return { products: data ?? [], error };
}

export function useEnsureProductSet() {
  const m = useEnsureProductSetMutation();
  return { ensureSet: m.mutateAsync, ensuring: m.isPending, ensuringKode: m.variables ?? null };
}

export type LineupState =
  | { status: "idle" }
  | { status: "processing"; requestId: string; style: string }
  | { status: "completed"; imageUrl: string }
  | { status: "failed"; error: string };

export function useLineupGeneration(setId: string, pollMs: number = LINEUP_POLL_MS) {
  const startMutation = useStartLineupMutation();
  const finishMutation = useFinishLineupMutation();
  const [state, setState] = useState<LineupState>({ status: "idle" });
  const finish = useRef(finishMutation.mutateAsync);
  finish.current = finishMutation.mutateAsync;

  useEffect(() => {
    if (state.status !== "processing") return;
    const timer = setTimeout(async () => {
      try {
        const res = await finish.current({
          setId,
          requestId: state.requestId,
          style: state.style,
        });
        if (res.status === "completed" && res.imageUrl) {
          setState({ status: "completed", imageUrl: res.imageUrl });
        } else if (res.status === "failed") {
          setState({ status: "failed", error: res.error ?? "Lineup warna gagal dibuat." });
        } else {
          setState((prev) => (prev.status === "processing" ? { ...prev } : prev));
        }
      } catch (err) {
        setState({
          status: "failed",
          error: err instanceof Error ? err.message : "Lineup warna gagal dibuat.",
        });
      }
    }, pollMs);
    return () => clearTimeout(timer);
  }, [state, setId, pollMs]);

  async function start(input: Omit<LineupStartInput, "setId">) {
    const requestId = await startMutation.mutateAsync({ ...input, setId });
    setState({ status: "processing", requestId, style: input.style });
  }

  return { state, start, starting: startMutation.isPending };
}

export function useTransferTargets(search: string, excludeKode: string | null) {
  const { data, isFetching, error } = useTransferTargetsQuery(search, excludeKode);
  return { targets: search.trim() ? (data ?? []) : [], searching: isFetching, error };
}

export type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  LineupColorDraft,
  PreviousPhoto,
  ProductPhoto,
  SeriDraft,
  TransferResult,
  TransferTarget,
  UngeneratedProduct,
} from "./schema";
export {
  BACKGROUND_SUMMARY,
  COST_PER_PHOTO,
  type CollagePick,
  canAddSeriDraft,
  canDelete,
  canRegenerate,
  cloudinaryThumb,
  collagePhotos,
  coverImage,
  displayLabel,
  doublePayWarning,
  downloadFileName,
  filterUngenerated,
  formatDate,
  formatRp,
  formatShortDate,
  generationLabel,
  generationPickKey,
  isRunning,
  isSameWarna,
  LINEUP_MAX_COLORS,
  LINEUP_STYLE_OPTIONS,
  lineupProblem,
  MAX_ADD_SERI,
  MAX_COLLAGE_SIZE,
  MAX_CORRECTION_NOTE,
  MAX_CORRECTION_REFERENCES,
  mainWarna,
  missingWarna,
  moveItem,
  parseSetTab,
  pickCollagePhoto,
  pickFromKey,
  productPhotoPickKey,
  publishPlan,
  publishWarnaText,
  type RegenerateBackground,
  readyLineupColors,
  readySeriEntries,
  recommendedPresetId,
  regenerateConfirmText,
  restoreConfirmText,
  roleLabel,
  type SetTab,
  STATUS_LABELS,
  STATUS_TONE,
  setTodo,
  setUsesPin,
  sortGenerations,
  sourcePhoto,
  totalPages,
  transferConfirmText,
  UNGENERATED_SHOWN,
} from "./utils";

import { useState } from "react";
import { usePoses } from "../poses";
import { useGeneratePollQuery, useProductSearchQuery, useStartGenerateMutation } from "./queries";
import type { GenerateForm, ImageSlotKey, PickerMode, ProductOption } from "./schema";
import {
  canAddSeri,
  emptyProductImages,
  initialForm,
  loadLastPick,
  saveLastPick,
  withMainWarna,
  withProduct,
  withSeriImage,
} from "./utils";

export function useStartGenerate() {
  const m = useStartGenerateMutation();
  return { start: m.mutateAsync, starting: m.isPending };
}

export function useGenerateProgress(setId: string | null) {
  const { data, error, isLoading } = useGeneratePollQuery(setId);
  return { progress: data ?? null, loading: isLoading, error };
}

export function useProductSearch(search: string, enabled = true) {
  const { data, isFetching, error } = useProductSearchQuery(search, enabled);
  return { products: data ?? [], searching: isFetching, error };
}

/** Finds one product by its exact code, for links like /generate?produk=D-118-RTW. */
export function useProductByKode(kode: string | null) {
  const { products, searching, error } = useProductSearch(kode ?? "", !!kode);
  const product = kode ? (products.find((p) => p.kode === kode) ?? null) : null;
  return { product, missing: !!kode && !product && !searching, error };
}

export function useGenerateForm() {
  const [form, setForm] = useState<GenerateForm>(() => initialForm(loadLastPick()));
  const [product, setProduct] = useState<ProductOption | null>(null);
  const colors = product?.kode === form.productKode ? (product?.warna ?? []) : [];
  const patch = (changes: Partial<GenerateForm>) => setForm((f) => ({ ...f, ...changes }));

  return {
    form,
    product: product?.kode === form.productKode ? product : null,
    setModel: (modelId: string) => patch({ modelId, poseId: "" }),
    setPose: (poseId: string) => patch({ poseId }),
    setPickerMode: (pickerMode: PickerMode) =>
      setForm((f) => ({
        ...f,
        pickerMode,
        productKode: null,
        productWarna: "",
        productImages: f.productKode ? emptyProductImages() : f.productImages,
        seriEntries: [],
      })),
    selectProduct: (next: ProductOption) => {
      setProduct(next);
      setForm((f) => withProduct(f, next));
    },
    setProductWarna: (productWarna: string) => patch({ productWarna }),
    pickMainWarna: (productWarna: string) => setForm((f) => withMainWarna(f, productWarna)),
    setUsePin: (usePin: boolean) => patch({ usePin }),
    setImage: (key: ImageSlotKey, url: string | null) =>
      setForm((f) => ({ ...f, productImages: { ...f.productImages, [key]: url } })),
    addSeri: (warna: string) =>
      setForm((f) =>
        canAddSeri(f, warna)
          ? { ...f, seriEntries: [...f.seriEntries, { warna: warna.trim(), image: null }] }
          : f,
      ),
    removeSeri: (warna: string) =>
      setForm((f) => ({ ...f, seriEntries: f.seriEntries.filter((e) => e.warna !== warna) })),
    setSeriImage: (warna: string, image: string | null) =>
      setForm((f) => withSeriImage(f, warna, image, colors)),
    setBackgroundMode: (backgroundMode: GenerateForm["backgroundMode"]) =>
      patch({ backgroundMode }),
    setBackgroundPreset: (backgroundPresetId: string) => patch({ backgroundPresetId }),
    toggleAccessory: (id: string) =>
      setForm((f) => ({
        ...f,
        accessoryPresetIds: f.accessoryPresetIds.includes(id)
          ? f.accessoryPresetIds.filter((x) => x !== id)
          : [...f.accessoryPresetIds, id],
      })),
    reset: () => setForm(initialForm(loadLastPick())),
    rememberPick: () => saveLastPick({ modelId: form.modelId, poseId: form.poseId }),
  };
}

export function useHasBackPose(modelId: string): boolean {
  const { poses } = usePoses(modelId);
  return poses.some((p) => p.is_active && p.is_back_view);
}

export type GenerateFormApi = ReturnType<typeof useGenerateForm>;

export type { GenerateForm, PolledGeneration, PollResult, ProductOption } from "./schema";
export {
  BACKGROUND_MODE_OPTIONS,
  buildPayload,
  canAddSeri,
  estimate,
  finishMessage,
  formatRp,
  IMAGE_SLOTS,
  isFinished,
  MAX_SERI,
  mainWarnaWarning,
  missingItems,
  optionsSummary,
  progressCount,
  roleLabel,
  seriWarnaOptions,
} from "./utils";

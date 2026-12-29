import type {
  GenerateForm,
  GenerateSetPayload,
  ImageSlotKey,
  PolledGeneration,
  PollStatus,
  ProductImages,
  ProductOption,
} from "./schema";

export const COST_PER_PHOTO = 2685;
export const MAX_SERI = 6;
export const POLL_INTERVAL_MS = 5000;
export const PRODUCT_SEARCH_LIMIT = 30;

export const IMAGE_SLOTS: {
  key: ImageSlotKey;
  label: string;
  hint?: string;
  required?: boolean;
  detail?: boolean;
}[] = [
  { key: "front", label: "Depan", required: true },
  { key: "back", label: "Belakang" },
  { key: "detailBack", label: "Detail Punggung", hint: "Bordir, motif, resleting", detail: true },
  { key: "detailNeck", label: "Detail Leher", detail: true },
  { key: "detailSleeve", label: "Detail Lengan", detail: true },
  { key: "detailHand", label: "Detail Tangan", hint: "Manset", detail: true },
  { key: "detailHem", label: "Detail Bawah", detail: true },
  { key: "fullBody", label: "Full Body", detail: true },
];

export const BACKGROUND_MODE_OPTIONS: {
  value: GenerateForm["backgroundMode"];
  label: string;
}[] = [
  { value: "auto", label: "Otomatis" },
  { value: "preset", label: "Pilih Gaya" },
  { value: "ai_improvised", label: "Improvisasi AI" },
];

export const ROLE_LABELS: Record<string, string> = {
  utama: "Utama",
  angle: "Tampak Belakang",
  seri: "Seri",
  seri_angle: "Seri Belakang",
};

export function emptyProductImages(): ProductImages {
  return {
    front: null,
    back: null,
    detailBack: null,
    detailNeck: null,
    detailSleeve: null,
    detailHand: null,
    detailHem: null,
    fullBody: null,
  };
}

export type LastPick = { modelId: string; poseId: string };

export const LAST_PICK_KEY = "studio_generate_last_pick_v1";

export function loadLastPick(): LastPick {
  try {
    const raw = JSON.parse(localStorage.getItem(LAST_PICK_KEY) ?? "null");
    if (raw && typeof raw.modelId === "string" && typeof raw.poseId === "string") {
      return { modelId: raw.modelId, poseId: raw.poseId };
    }
  } catch {
    return { modelId: "", poseId: "" };
  }
  return { modelId: "", poseId: "" };
}

export function saveLastPick(pick: LastPick): void {
  try {
    localStorage.setItem(LAST_PICK_KEY, JSON.stringify(pick));
  } catch {
    return;
  }
}

export function initialForm(last: LastPick = { modelId: "", poseId: "" }): GenerateForm {
  return {
    modelId: last.modelId,
    poseId: last.poseId,
    pickerMode: "produk",
    productKode: null,
    productWarna: "",
    productImages: emptyProductImages(),
    seriEntries: [],
    backgroundMode: "auto",
    backgroundPresetId: "",
    accessoryPresetIds: [],
    usePin: false,
  };
}

export function readySeri(form: GenerateForm): { warna: string; image: string }[] {
  return form.seriEntries
    .filter((e): e is { warna: string; image: string } => !!e.image && e.warna.trim().length > 0)
    .map((e) => ({ warna: e.warna.trim(), image: e.image }));
}

export function estimate(form: GenerateForm): { photos: number; cost: number } {
  const photos = 2 + readySeri(form).length * 2;
  return { photos, cost: photos * COST_PER_PHOTO };
}

export function missingItems(form: GenerateForm, hasBackPose: boolean): string[] {
  const items: string[] = [];
  if (form.pickerMode === "produk" && !form.productKode) items.push("produk");
  if (!form.productImages.front) items.push("foto depan");
  if (!form.modelId) items.push("model");
  if (!form.poseId) items.push("pose");
  if (form.modelId && !hasBackPose) items.push("pose belakang model");
  if (form.backgroundMode === "preset" && !form.backgroundPresetId) items.push("gaya background");
  return items;
}

export function optionsSummary(form: GenerateForm, backgroundName?: string): string {
  const bg =
    form.backgroundMode === "preset"
      ? (backgroundName ?? "Gaya belum dipilih")
      : form.backgroundMode === "auto"
        ? "Gaya otomatis"
        : "Improvisasi AI";
  const parts = [bg];
  if (form.accessoryPresetIds.length) parts.push(`${form.accessoryPresetIds.length} aksesoris`);
  if (form.usePin) parts.push("pakai pin");
  return parts.join(", ");
}

export function buildPayload(form: GenerateForm): GenerateSetPayload {
  if (!form.productImages.front) throw new Error("Upload foto produk tampak depan.");
  const productImages: GenerateSetPayload["productImages"] = { front: form.productImages.front };
  for (const [key, url] of Object.entries(form.productImages) as [ImageSlotKey, string | null][]) {
    if (url && key !== "front") productImages[key] = url;
  }
  const warna = form.productWarna.trim();
  return {
    modelId: form.modelId,
    poseId: form.poseId,
    ...(form.pickerMode === "produk" && form.productKode ? { productKode: form.productKode } : {}),
    backgroundMode: form.backgroundMode,
    ...(form.backgroundMode === "preset" && form.backgroundPresetId
      ? { backgroundPresetId: form.backgroundPresetId }
      : {}),
    accessoryPresetIds: form.accessoryPresetIds,
    productImages,
    ...(warna ? { productWarna: warna } : {}),
    seriEntries: readySeri(form),
    usePin: form.usePin,
  };
}

export function canAddSeri(form: GenerateForm, warna: string): boolean {
  const name = warna.trim().toUpperCase();
  if (!name || form.seriEntries.length >= MAX_SERI) return false;
  return !form.seriEntries.some((e) => e.warna.trim().toUpperCase() === name);
}

const sameWarna = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

/** Another product starts without the old one's photos. A sample keeps them when it gets its code. */
export function withProduct(form: GenerateForm, next: ProductOption): GenerateForm {
  const colors = next.warna ?? [];
  const base = { ...form, pickerMode: "produk" as const, productKode: next.kode };
  if (form.productKode) {
    return {
      ...base,
      productWarna: colors[0] ?? "",
      productImages: emptyProductImages(),
      seriEntries: [],
    };
  }
  const own = (warna: string) => colors.find((c) => sameWarna(c, warna));
  const productWarna = own(form.productWarna) ?? colors[0] ?? form.productWarna;
  return {
    ...base,
    productWarna,
    seriEntries: form.seriEntries
      .map((e) => ({ ...e, warna: own(e.warna) ?? e.warna }))
      .filter((e) => !sameWarna(e.warna, productWarna)),
  };
}

/**
 * Fills one colour's photo. A colour of the product gets its entry on the first photo. An upload
 * that ends after its colour became the main one or was removed is dropped, or it would be paid
 * for without showing on the page.
 */
export function withSeriImage(
  form: GenerateForm,
  warna: string,
  image: string | null,
  productColors: string[],
): GenerateForm {
  if (sameWarna(warna, form.productWarna)) return form;
  if (form.seriEntries.some((e) => sameWarna(e.warna, warna))) {
    return {
      ...form,
      seriEntries: form.seriEntries.map((e) => (sameWarna(e.warna, warna) ? { ...e, image } : e)),
    };
  }
  const known = productColors.some((c) => sameWarna(c, warna));
  if (!image || !known || !canAddSeri(form, warna)) return form;
  return { ...form, seriEntries: [...form.seriEntries, { warna: warna.trim(), image }] };
}

/** Picks another main colour. Photos stay with their own colour, front and back. */
export function withMainWarna(form: GenerateForm, productWarna: string): GenerateForm {
  const taken = form.seriEntries.find((e) => sameWarna(e.warna, productWarna));
  if (!taken) return { ...form, productWarna };
  const rest = form.seriEntries.filter((e) => e !== taken);
  const { front, back } = form.productImages;
  if (!taken.image) return { ...form, productWarna, seriEntries: rest };
  return {
    ...form,
    productWarna,
    productImages: { ...form.productImages, front: taken.image, back: taken.back ?? null },
    seriEntries:
      (front || back) && form.productWarna
        ? [...rest, { warna: form.productWarna, image: front, back }]
        : rest,
  };
}

/** The catalog names the main photo after the product's first colour, whatever colour it shows. */
export function mainWarnaWarning(productWarna: string, productColors: string[]): string | null {
  const first = productColors[0];
  if (!first || !productWarna.trim() || sameWarna(first, productWarna)) return null;
  return `Awas salah warna: di katalog, foto utama selalu dikasih nama ${first}. Kalau utamanya ${productWarna.trim()}, pembeli lihat foto ${productWarna.trim()} dengan nama ${first}.`;
}

/** Every colour that can get its own photo: the product's colours, then the typed ones. */
export function seriWarnaOptions(
  form: GenerateForm,
  productWarna: string[],
): { warna: string; image: string | null; back?: string | null; typed: boolean }[] {
  const own = productWarna
    .filter((w, i) => w.trim() && productWarna.findIndex((x) => sameWarna(x, w)) === i)
    .filter((w) => !sameWarna(w, form.productWarna))
    .map((warna) => {
      const entry = form.seriEntries.find((e) => sameWarna(e.warna, warna));
      return { warna, image: entry?.image ?? null, back: entry?.back, typed: false };
    });
  const typed = form.seriEntries
    .filter((e) => !productWarna.some((w) => sameWarna(w, e.warna)))
    .map((e) => ({ warna: e.warna, image: e.image, back: e.back, typed: true }));
  return [...own, ...typed];
}

export function isFinished(status: PollStatus | undefined): boolean {
  return status === "completed" || status === "partial" || status === "failed";
}

export function progressCount(generations: PolledGeneration[]): { done: number; total: number } {
  const done = generations.filter((g) => g.status === "completed" || g.status === "failed").length;
  return { done, total: generations.length };
}

export function roleLabel(gen: Pick<PolledGeneration, "image_role" | "variant_warna">): string {
  const base = ROLE_LABELS[gen.image_role] ?? gen.image_role;
  return gen.variant_warna ? `${base} · ${gen.variant_warna}` : base;
}

export function finishMessage(status: PollStatus): string {
  if (status === "completed") return "Semua foto selesai. Hasilnya juga ada di Hasil Foto.";
  if (status === "partial")
    return "Sebagian foto gagal. Foto yang berhasil sudah tersimpan di Hasil Foto.";
  return "Semua foto gagal dibuat. Cek pesan di tiap foto lalu coba lagi.";
}

export function sanitizeSearch(term: string): string {
  return term.replace(/[%,()]/g, " ").trim();
}

export function formatRp(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

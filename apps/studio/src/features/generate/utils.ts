import type {
  GenerateForm,
  GenerateSetPayload,
  ImageSlotKey,
  PolledGeneration,
  PollStatus,
  ProductImages,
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
  { key: "detailHem", label: "Detail Bagian Bawah", detail: true },
  { key: "fullBody", label: "Full Body (Atas-Bawah)", detail: true },
];

export const BACKGROUND_MODE_OPTIONS: {
  value: GenerateForm["backgroundMode"];
  label: string;
}[] = [
  { value: "auto", label: "Otomatis" },
  { value: "preset", label: "Pilih Preset" },
  { value: "ai_improvised", label: "Improvisasi AI" },
];

export const ROLE_LABELS: Record<string, string> = {
  utama: "Utama",
  angle: "Tampak Belakang",
  seri: "Seri Warna",
  seri_angle: "Seri Warna (Belakang)",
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
      ? (backgroundName ?? "belum dipilih")
      : (
          BACKGROUND_MODE_OPTIONS.find((o) => o.value === form.backgroundMode)?.label ?? ""
        ).toLowerCase();
  const parts = [`Background ${bg}`];
  if (form.accessoryPresetIds.length) parts.push(`${form.accessoryPresetIds.length} aksesoris`);
  const seri = readySeri(form).length;
  if (seri) parts.push(`${seri} seri warna`);
  return parts.join(" · ");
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
  };
}

export function canAddSeri(form: GenerateForm, warna: string): boolean {
  const name = warna.trim().toUpperCase();
  if (!name || form.seriEntries.length >= MAX_SERI) return false;
  return !form.seriEntries.some((e) => e.warna.trim().toUpperCase() === name);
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
  if (status === "completed") return "Semua foto selesai. Hasilnya juga ada di halaman History.";
  if (status === "partial")
    return "Sebagian foto gagal. Foto yang berhasil sudah tersimpan di History.";
  return "Semua foto gagal dibuat. Cek pesan di tiap foto lalu coba lagi.";
}

export function sanitizeSearch(term: string): string {
  return term.replace(/[%,()]/g, " ").trim();
}

export function formatRp(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

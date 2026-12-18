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
}[] = [
  { key: "front", label: "Depan", required: true },
  { key: "back", label: "Belakang" },
  {
    key: "detailBack",
    label: "Detail Punggung",
    hint: "Close-up bagian belakang (bordir, motif, resleting punggung)",
  },
  { key: "detailNeck", label: "Detail Leher" },
  { key: "detailSleeve", label: "Detail Lengan" },
  {
    key: "detailHand",
    label: "Detail Tangan",
    hint: "Manset atau pergelangan tangan, beda dari Detail Lengan",
  },
  { key: "detailHem", label: "Detail Bagian Bawah" },
  { key: "fullBody", label: "Full Body (Atas-Bawah)" },
];

export const BACKGROUND_MODE_OPTIONS: {
  value: GenerateForm["backgroundMode"];
  label: string;
  hint: string;
}[] = [
  {
    value: "auto",
    label: "Otomatis",
    hint: "Sistem memilih preset atau membuat background sendiri.",
  },
  { value: "preset", label: "Pilih Preset", hint: "Pakai salah satu background kurasi." },
  {
    value: "ai_improvised",
    label: "Improvisasi AI",
    hint: "AI meracik background baru setiap kali.",
  },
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

export function initialForm(): GenerateForm {
  return {
    modelId: "",
    poseId: "",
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

export function missingSteps(form: GenerateForm, hasBackPose: boolean): string[] {
  const missing: string[] = [];
  if (!form.modelId) missing.push("Pilih model.");
  if (!form.poseId) missing.push("Pilih pose.");
  if (form.modelId && !hasBackPose) {
    missing.push('Model ini belum punya "Pose Belakang". Tandai satu pose di halaman Poses.');
  }
  if (form.pickerMode === "produk" && !form.productKode)
    missing.push("Pilih produk, atau ganti ke mode Sampel.");
  if (!form.productImages.front) missing.push("Upload foto produk tampak depan.");
  if (form.backgroundMode === "preset" && !form.backgroundPresetId)
    missing.push("Pilih preset background.");
  return missing;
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

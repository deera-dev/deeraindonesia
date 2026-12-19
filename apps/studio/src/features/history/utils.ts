import type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  LineupColorDraft,
  PublishImageIds,
  SeriDraft,
  TransferTarget,
} from "./schema";

export const PAGE_SIZE = 10;

export const ROLE_LABELS: Record<string, string> = {
  utama: "Utama",
  angle: "Angle (Belakang)",
  seri: "Seri Warna",
  seri_angle: "Seri Warna (Belakang)",
  kolase_gabungan: "Kolase Gabungan",
  kolase_detail: "Kolase Detail",
  kolase_warna: "Lineup Warna",
  kolase_pilihan: "Kolase Pilihan",
  detail: "Detail (lama)",
};

export const STATUS_LABELS: Record<GenerationSetStatus, string> = {
  queued: "Antre",
  processing: "Diproses",
  completed: "Selesai",
  partial: "Sebagian",
  failed: "Gagal",
};

export const STATUS_TONE: Record<GenerationSetStatus, "success" | "gold" | "danger" | "muted"> = {
  completed: "success",
  partial: "gold",
  processing: "gold",
  queued: "muted",
  failed: "danger",
};

const ROLE_ORDER = Object.keys(ROLE_LABELS);

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export const LINEUP_POLL_MS = 5000;
export const LINEUP_MIN_COLORS = 2;
export const LINEUP_MAX_COLORS = 7;

export const LINEUP_STYLE_OPTIONS = [
  { value: "hanger", label: "Digantung di hanger" },
  { value: "fanned", label: "Berdiri berjejer" },
  { value: "folded", label: "Terlipat rapi" },
  { value: "flatlay", label: "Flat lay dari atas" },
  { value: "vertical", label: "Tumpukan tegak (potret)" },
];

export function lineupDraftFromSet(
  set: Pick<GenerationSet, "lineup_color_refs" | "lineup_color_order">,
): LineupColorDraft[] {
  const refs = set.lineup_color_refs;
  const order = set.lineup_color_order.filter((w) => refs.some((r) => r.warna === w));
  const rest = refs.map((r) => r.warna).filter((w) => !order.includes(w));
  return [...order, ...rest].map((warna) => {
    const ref = refs.find((r) => r.warna === warna);
    return { warna, image: ref?.image ?? null };
  });
}

export function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}

export function lineupProblem(colors: LineupColorDraft[]): string | null {
  if (colors.length < LINEUP_MIN_COLORS) return `Tambahkan minimal ${LINEUP_MIN_COLORS} warna.`;
  if (colors.length > LINEUP_MAX_COLORS) return `Maksimal ${LINEUP_MAX_COLORS} warna.`;
  if (colors.some((c) => !c.warna.trim())) return "Isi nama setiap warna.";
  if (colors.some((c) => !c.image)) return "Upload foto untuk setiap warna.";
  const names = colors.map((c) => c.warna.trim().toUpperCase());
  if (new Set(names).size !== names.length) return "Ada nama warna yang dobel.";
  return null;
}

export function readyLineupColors(colors: LineupColorDraft[]): { warna: string; image: string }[] {
  return colors.map((c) => ({ warna: c.warna.trim().toUpperCase(), image: c.image as string }));
}

export function generationLabel(gen: Pick<Generation, "image_role" | "variant_warna">): string {
  const base = roleLabel(gen.image_role);
  const isSeri = gen.image_role === "seri" || gen.image_role === "seri_angle";
  return isSeri && gen.variant_warna ? `${base} — ${gen.variant_warna}` : base;
}

export function displayLabel(set: Pick<GenerationSet, "product_kode" | "sampel_nomor">): string {
  return set.sampel_nomor ?? set.product_kode ?? "—";
}

export function sortGenerations(gens: Generation[]): Generation[] {
  const rank = (role: string) => {
    const i = ROLE_ORDER.indexOf(role);
    return i === -1 ? ROLE_ORDER.length : i;
  };
  return [...gens].sort(
    (a, b) => rank(a.image_role) - rank(b.image_role) || a.created_at.localeCompare(b.created_at),
  );
}

export function coverImage(set: GenerationSet): string | null {
  const utama = set.ai_generations.find((g) => g.image_role === "utama");
  return utama ? (utama.output_thumb_url ?? utama.output_image_url) : null;
}

export function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, "").trim();
}

export function totalPages(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRp(value: number | null): string {
  return value === null ? "—" : `Rp ${value.toLocaleString("id-ID")}`;
}

export const TRANSFER_SEARCH_LIMIT = 8;

export type PublishPlan = { ok: true; imageIds: PublishImageIds } | { ok: false; error: string };

export function publishPlan(
  set: Pick<GenerationSet, "product_kode" | "ai_generations">,
): PublishPlan {
  if (!set.product_kode) return { ok: false, error: "Set sampel belum punya kode produk." };
  const gens = set.ai_generations;
  const utama = gens.find((g) => g.image_role === "utama");
  const detail = gens.filter((g) => g.image_role !== "utama" && g.image_role !== "seri");
  const seri = gens.filter((g) => g.image_role === "seri");
  if (!utama || utama.status !== "completed") {
    return { ok: false, error: "Foto utama belum ada atau gagal, jadi belum bisa dipublish." };
  }
  if (detail.some((g) => g.status !== "completed")) {
    return { ok: false, error: "Ada foto angle atau kolase yang belum selesai atau gagal." };
  }
  if (seri.some((g) => g.status !== "completed")) {
    return { ok: false, error: "Ada foto seri warna yang belum selesai atau gagal." };
  }
  return {
    ok: true,
    imageIds: { utama: utama.id, detail: detail.map((g) => g.id), seri: seri.map((g) => g.id) },
  };
}

export function transferConfirmText(
  set: Pick<GenerationSet, "product_kode" | "published_at">,
  target: TransferTarget,
): string {
  const base = `Set ini pindah dari "${set.product_kode}" ke "${target.kode}" (${target.nama}). Foto tidak digenerate ulang, hanya kode produknya yang berubah.`;
  if (!set.published_at) return base;
  return `${base} Set ini sudah pernah dipublish, jadi setelah pindah akan otomatis dipublish ulang ke katalog "${target.kode}". Katalog "${set.product_kode}" tidak dibersihkan otomatis, cek manual kalau perlu.`;
}

export const MAX_ADD_SERI = 6;
export const COST_PER_PHOTO = 2685;

export function readySeriEntries(drafts: SeriDraft[]): { warna: string; image: string }[] {
  return drafts
    .filter((d): d is { warna: string; image: string } => !!d.image && d.warna.trim().length > 0)
    .map((d) => ({ warna: d.warna.trim(), image: d.image }));
}

export function canAddSeriDraft(drafts: SeriDraft[], warna: string): boolean {
  const name = warna.trim().toUpperCase();
  if (!name || drafts.length >= MAX_ADD_SERI) return false;
  return !drafts.some((d) => d.warna.trim().toUpperCase() === name);
}

export function isRunning(status: GenerationSetStatus): boolean {
  return status === "queued" || status === "processing";
}

export const MAX_CORRECTION_NOTE = 500;
export const MAX_CORRECTION_REFERENCES = 3;
const REGENERATABLE_ROLES = ["utama", "angle", "seri", "seri_angle"];

export function canRegenerate(
  gen: Pick<Generation, "image_role" | "status">,
  setStatus: GenerationSetStatus,
): boolean {
  if (isRunning(setStatus)) return false;
  if (!REGENERATABLE_ROLES.includes(gen.image_role)) return false;
  return gen.status === "completed" || gen.status === "failed";
}

export function regenerateConfirmText(
  gen: Pick<Generation, "image_role">,
  note: string,
  lockGarment = false,
): string {
  const base =
    lockGarment && note.trim()
      ? "AI memperbaiki foto yang sekarang sesuai catatanmu, produknya tidak diubah."
      : note.trim()
        ? "AI membuat ulang foto ini mengikuti catatan perbaikanmu."
        : "AI membuat ulang foto ini dengan hasil acak yang baru.";
  const others = gen.image_role === "utama" ? " Foto lain di set ini tidak ikut dibuat ulang." : "";
  return `${base}${others} Perkiraan biaya ${formatRp(COST_PER_PHOTO)}, dipotong dari saldo fal.ai.`;
}

export function collagePhotos(gens: Generation[]): Generation[] {
  return gens.filter((g) => g.status === "completed" && !!g.output_image_url);
}

export function pickCollagePhoto(picked: string[], id: string): string[] {
  if (picked.includes(id)) return picked.filter((p) => p !== id);
  return picked.length >= 2 ? [picked[1] as string, id] : [...picked, id];
}

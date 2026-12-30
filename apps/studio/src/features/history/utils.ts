import type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  LineupColorDraft,
  PreviousPhoto,
  ProductPhoto,
  ProductPhotoRow,
  PublishImageIds,
  SeriDraft,
  TransferTarget,
  UngeneratedProduct,
} from "./schema";

export const PAGE_SIZE = 10;
export const SET_POLL_MS = 5000;

/** Parts of a result page, also in its address as `bagian`. */
export type SetTab = "foto" | "kolase" | "jejer";

export function parseSetTab(value: string | undefined): SetTab {
  return value === "kolase" || value === "jejer" ? value : "foto";
}

export const ROLE_LABELS: Record<string, string> = {
  utama: "Utama",
  angle: "Belakang",
  seri: "Seri",
  seri_angle: "Seri Belakang",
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

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export const STATUS_TONE: Record<GenerationSetStatus, StatusTone> = {
  completed: "success",
  partial: "warning",
  processing: "info",
  queued: "neutral",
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

type WarnaImages = Record<string, { image?: string } | null> | null | undefined;

/** Photos of a colour that are saved somewhere, by colour in capitals. The uploaded ones win. */
export function savedColorPhotos(
  set: Pick<GenerationSet, "ai_generations" | "product_warna" | "product_images">,
  catalog: WarnaImages,
): Map<string, string> {
  const photos = new Map<string, string>();
  const add = (warna: string | null | undefined, image: string | null | undefined) => {
    if (warna?.trim() && image) photos.set(upper(warna), image);
  };
  for (const [warna, entry] of Object.entries(catalog ?? {})) add(warna, entry?.image);
  for (const gen of set.ai_generations) {
    if (gen.image_role === "seri") add(gen.variant_warna, gen.variant_product_images?.image);
  }
  add(set.product_warna, set.product_images?.front || set.product_images?.fullBody);
  return photos;
}

/** The lineup to start with: what was saved for it, then product colours that have a photo. */
export function lineupDraft(
  set: Pick<GenerationSet, "lineup_color_refs" | "lineup_color_order">,
  productColors: string[],
  photos: Map<string, string>,
): LineupColorDraft[] {
  const draft = lineupDraftFromSet(set);
  for (const warna of productColors) {
    const image = photos.get(upper(warna));
    if (!image || draft.length >= LINEUP_MAX_COLORS) continue;
    if (!draft.some((d) => isSameWarna(d.warna, warna))) draft.push({ warna, image });
  }
  return draft;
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

export const MAX_COLLAGE_SIZE = 40;

/** The sizes of a product as the collage prints them: each one once, in catalog order. */
export function sizeText(variants: { size: string }[]): string {
  return [...new Set(variants.map((v) => v.size.trim()).filter(Boolean))].join(" / ");
}

export function generationLabel(gen: Pick<Generation, "image_role" | "variant_warna">): string {
  const base = roleLabel(gen.image_role);
  const isSeri = gen.image_role === "seri" || gen.image_role === "seri_angle";
  return isSeri && gen.variant_warna ? `${base} ${gen.variant_warna}` : base;
}

export function displayLabel(set: Pick<GenerationSet, "product_kode" | "sampel_nomor">): string {
  return set.sampel_nomor ?? set.product_kode ?? "—";
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

/** What still has to happen with a set, in one or two words. Null when it is in the catalog. */
export function setTodo(
  set: Pick<GenerationSet, "status" | "published_at" | "product_kode">,
): string | null {
  if (set.status !== "completed") {
    return set.status === "partial" ? "Sebagian gagal" : STATUS_LABELS[set.status];
  }
  if (set.published_at) return null;
  return set.product_kode ? "Belum dipasang" : "Sampel";
}

/** The uploaded product photo that belongs to a result, to compare them. */
export function sourcePhoto(
  set: Pick<GenerationSet, "product_images">,
  gen: Pick<Generation, "image_role">,
): string | null {
  if (gen.image_role === "utama") return set.product_images?.front || null;
  if (gen.image_role === "angle") return set.product_images?.back || null;
  return null;
}

const upper = (warna: string) => warna.trim().toUpperCase();

/** Product colours that have no photo in this set yet. */
export function missingWarna(
  colors: string[],
  set: Pick<GenerationSet, "ai_generations">,
): string[] {
  const made = new Set(set.ai_generations.map((g) => upper(g.variant_warna ?? "")));
  return colors.filter((w) => upper(w) && !made.has(upper(w)));
}

export interface MainWarna {
  warna: string | null;
  /** False when the colour is only the most likely one. */
  sure: boolean;
}

type ChosenWarna = Pick<GenerationSet, "ai_generations" | "product_warna">;

/** The colour of the main photo: the chosen one, or worked out for a set that has none. */
export function mainWarna(set: ChosenWarna, colors: string[]): MainWarna {
  if (!set.ai_generations.some((g) => g.image_role === "utama")) return { warna: null, sure: true };
  const chosen = set.product_warna?.trim();
  if (chosen)
    return { warna: colors.find((w) => upper(w) === upper(chosen)) ?? chosen, sure: true };
  const missing = missingWarna(colors, set);
  const [only] = missing;
  if (only && missing.length === 1) return { warna: only, sure: true };
  const first = missing.find((w) => w === colors[0]);
  return { warna: first ?? null, sure: false };
}

export function isSameWarna(a: string, b: string | null): boolean {
  return b !== null && upper(a) === upper(b);
}

/** Said before paying for a colour that may already be the main photo. */
export function doublePayWarning(warna: string[], main: MainWarna): string | null {
  if (warna.some((w) => isSameWarna(w, main.warna))) {
    return `${main.warna} kayaknya udah jadi foto utama set ini, jadi kamu bisa bayar warna yang sama dua kali.`;
  }
  if (main.sure) return null;
  return `Cek foto utamanya dulu. Kalau warnanya ${warna.join(" atau ")}, kamu bayar warna yang sama dua kali.`;
}

/** Says which name the main photo gets. Without a chosen colour that is the product's first one. */
export function publishWarnaText(set: ChosenWarna, colors: string[]): string {
  const [first] = colors;
  const chosen = set.product_warna?.trim();
  if (first && colors.length > 1 && chosen) {
    return colors.some((w) => isSameWarna(w, chosen))
      ? `Foto utamanya dikasih nama ${upper(chosen)}, sesuai warna utama yang dipilih.`
      : `Awas salah warna: ${upper(chosen)} nggak ada di daftar warna produk ini, jadi foto utamanya dikasih nama ${first}.`;
  }
  if (!first) return "Foto utamanya dikasih nama warna pertama produk ini. Pastiin warnanya sama.";
  if (colors.length === 1) return "";
  if (set.ai_generations.some((g) => isSameWarna(g.variant_warna ?? "", first))) {
    return `Awas salah warna: set ini punya foto ${first} sendiri, jadi foto utamanya kayaknya warna lain. Di katalog foto utama itu tetap dikasih nama ${first}.`;
  }
  return `Foto utamanya dikasih nama ${first}. Pastiin warnanya emang ${first}.`;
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

export function coverImage(set: Pick<GenerationSet, "ai_generations">): string | null {
  const hasImage = (g: Generation) => !!(g.output_thumb_url ?? g.output_image_url);
  const utama = set.ai_generations.find((g) => g.image_role === "utama" && hasImage(g));
  const cover =
    utama ??
    [...set.ai_generations]
      .filter((g) => g.status === "completed" && hasImage(g))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return cover ? (cover.output_thumb_url ?? cover.output_image_url) : null;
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
    return {
      ok: false,
      error: "Foto utama belum ada atau gagal, jadi belum bisa dipasang di katalog.",
    };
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
  set: Pick<GenerationSet, "product_kode" | "published_at" | "product_warna">,
  target: TransferTarget,
): string {
  const base = `Set ini pindah dari "${set.product_kode}" ke "${target.kode}". Foto tidak digenerate ulang, hanya kode produknya yang berubah.`;
  if (!set.published_at) return base;
  const chosen = set.product_warna?.trim();
  const mainName = chosen
    ? `Foto utamanya dikasih nama ${upper(chosen)} kalau "${target.kode}" punya warna itu. Kalau nggak punya, dikasih nama warna pertamanya.`
    : `Foto utamanya dikasih nama warna pertama "${target.kode}", pastiin warnanya sama.`;
  return `${base} Set ini sudah pernah dipasang di katalog, jadi setelah pindah akan otomatis dipasang ulang ke katalog "${target.kode}". Katalog "${set.product_kode}" tidak dibersihkan otomatis, cek manual kalau perlu. ${mainName}`;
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

export function setUsesPin(set: Pick<GenerationSet, "product_images">): boolean {
  return set.product_images?.usePin === true;
}

export function isRunning(status: GenerationSetStatus): boolean {
  return status === "queued" || status === "processing";
}

/** Puts each photo's earlier picture with it. A running set has nothing to bring back yet. */
export function withPrevious(set: GenerationSet, previous: PreviousPhoto[]): GenerationSet {
  if (previous.length === 0 || isRunning(set.status)) return set;
  return {
    ...set,
    ai_generations: set.ai_generations.map((gen) => {
      const found = previous.find((p) => p.generationId === gen.id);
      return found ? { ...gen, previous: found } : gen;
    }),
  };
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

export function canDelete(
  gen: Pick<Generation, "image_role" | "status">,
  setStatus: GenerationSetStatus,
): boolean {
  if (isRunning(setStatus)) return false;
  return gen.image_role !== "utama" && gen.status !== "queued" && gen.status !== "processing";
}

export function regenerateConfirmText(
  gen: Pick<Generation, "image_role">,
  note: string,
  lockGarment = false,
  background: RegenerateBackground["mode"] = "keep",
): string {
  const scene =
    background === "keep"
      ? "background-nya tetap sama"
      : background === "random"
        ? "background-nya diganti acak"
        : "background-nya diganti sesuai pilihanmu";
  const base =
    lockGarment && note.trim()
      ? "AI ngubah yang kamu tulis aja, bagian lain di foto ini tetap sama."
      : note.trim()
        ? `AI membuat ulang foto ini mengikuti catatan perbaikanmu, ${scene}.`
        : `AI membuat ulang foto ini, ${scene}.`;
  const others = gen.image_role === "utama" ? " Foto lain di set ini tidak ikut dibuat ulang." : "";
  return `${base}${others} Perkiraan biaya ${formatRp(COST_PER_PHOTO)}, dipotong dari saldo fal.ai.`;
}

export function restoreConfirmText(
  set: Pick<GenerationSet, "published_at">,
  gen: Pick<Generation, "video_url">,
): string {
  return [
    "Foto yang sekarang tetap disimpan, jadi bisa kamu tuker lagi. Gratis.",
    set.published_at ? "Katalog belum berubah sampai kamu tekan Pasang Ulang." : null,
    gen.video_url ? "Videonya nggak ikut berubah." : null,
  ]
    .filter(Boolean)
    .join(" ");
}

export function collagePhotos(gens: Generation[]): Generation[] {
  return gens.filter((g) => g.status === "completed" && !!g.output_image_url);
}

export const UNGENERATED_SHOWN = 12;
const UPLOAD_MARKER = "/image/upload/";

export function cloudinaryThumb(url: string, width = 240): string {
  return url.includes(UPLOAD_MARKER)
    ? url.replace(UPLOAD_MARKER, `${UPLOAD_MARKER}w_${width},c_limit,f_auto,q_auto/`)
    : url;
}

export function collectProductPhotos(row: ProductPhotoRow | null): ProductPhoto[] {
  if (!row) return [];
  const sources: { url: string; label: string }[] = [];
  if (row.image) sources.push({ url: row.image, label: "Foto Utama" });
  row.detail.forEach((url, i) => sources.push({ url, label: `Foto Detail ${i + 1}` }));
  if (row.seri_warna) sources.push({ url: row.seri_warna, label: "Foto Seri Warna" });
  const seen = new Set<string>();
  return sources
    .filter((p) => p.url.includes(UPLOAD_MARKER) && !seen.has(p.url) && !!seen.add(p.url))
    .map((p) => ({ ...p, thumb: cloudinaryThumb(p.url) }));
}

export function filterUngenerated(
  products: UngeneratedProduct[],
  query: string,
): UngeneratedProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter(
    (p) => p.kode.toLowerCase().includes(q) || (p.bahan ?? "").toLowerCase().includes(q),
  );
}

export type CollagePick = { generationId: string } | { imageUrl: string };

export function generationPickKey(id: string): string {
  return `gen:${id}`;
}

export function productPhotoPickKey(url: string): string {
  return `url:${url}`;
}

export function pickFromKey(key: string): CollagePick {
  return key.startsWith("gen:") ? { generationId: key.slice(4) } : { imageUrl: key.slice(4) };
}

export function pickCollagePhoto(picked: string[], id: string): string[] {
  if (picked.includes(id)) return picked.filter((p) => p !== id);
  return picked.length >= 2 ? [picked[1] as string, id] : [...picked, id];
}

export type RegenerateBackground =
  | { mode: "keep" }
  | { mode: "random" }
  | { mode: "preset"; presetId: string };

export const BACKGROUND_SUMMARY: Record<RegenerateBackground["mode"], string> = {
  keep: "Background tetap",
  random: "Background acak",
  preset: "Background pilihan",
};

const RECOMMENDED_PRESET_NAME = "Fashion Show Runway";

export function recommendedPresetId<T extends { id: string; name: string }>(
  presets: T[],
): string | null {
  return (presets.find((p) => p.name === RECOMMENDED_PRESET_NAME) ?? presets[0])?.id ?? null;
}

export function downloadFileName(
  set: Pick<GenerationSet, "product_kode" | "sampel_nomor">,
  gen: Pick<Generation, "image_role" | "variant_warna">,
): string {
  const base = set.product_kode ?? (set.sampel_nomor ? `sampel-${set.sampel_nomor}` : "foto");
  const label = gen.variant_warna ? `${gen.image_role}-${gen.variant_warna}` : gen.image_role;
  return `${base}-${label}`.replace(/[^\w-]+/g, "-").toLowerCase() + ".jpg";
}

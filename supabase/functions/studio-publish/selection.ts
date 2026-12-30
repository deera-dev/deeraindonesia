export interface PublishImageIds {
  utama: string;
  detail: string[];
  seri: string[];
}

export interface GenerationStatusRow {
  id: string;
  image_role: string;
  status: string;
}

export interface TransferInput {
  generationSetId: string;
  newKode: string;
}

export function deriveDefaultImageIds(
  generations: GenerationStatusRow[],
): { imageIds: PublishImageIds; allCompleted: boolean } | null {
  const utama = generations.find((g) => g.image_role === "utama");
  if (!utama) return null;
  const detail = generations.filter((g) => g.image_role !== "utama" && g.image_role !== "seri");
  const seri = generations.filter((g) => g.image_role === "seri");
  const allCompleted = [utama, ...detail, ...seri].every((g) => g.status === "completed");
  return {
    imageIds: { utama: utama.id, detail: detail.map((d) => d.id), seri: seri.map((s) => s.id) },
    allCompleted,
  };
}

export function slugifyWarna(warna: string): string {
  return warna
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function parseTransferInput(raw: unknown): TransferInput {
  const input = (raw ?? {}) as Record<string, unknown>;
  const generationSetId =
    typeof input.generationSetId === "string" ? input.generationSetId.trim() : "";
  const newKode = typeof input.newKode === "string" ? input.newKode.trim() : "";
  if (!generationSetId) throw new Error("generationSetId wajib diisi");
  if (!newKode) throw new Error("Kode produk tujuan wajib diisi");
  return { generationSetId, newKode };
}

export const REPUBLISH_INCOMPLETE =
  "Ada foto yang belum selesai digenerate. Publish ulang otomatis dilewati, publish manual setelah semua foto selesai.";
export const REPUBLISH_FAILED =
  "Publish ulang otomatis gagal. Publish manual dari halaman History.";

export type WarnaImages = Record<string, { image: string }>;

/**
 * The colour the main photo has to be saved under, in the product's own spelling. Null when the
 * catalog already gives it the right name (the first colour) or the product doesn't have it.
 */
export function mainWarnaToSave(
  chosen: string | null | undefined,
  productColors: string[] | null | undefined,
): string | null {
  const name = chosen?.trim().toUpperCase();
  const colors = productColors ?? [];
  const own = name ? colors.find((w) => w.trim().toUpperCase() === name) : undefined;
  return own && own !== colors[0] ? own : null;
}

/** The main photo is overwritten in place, so a colour that still points at it would change too. */
export function withoutMainPhoto(existing: WarnaImages | null | undefined): WarnaImages {
  return Object.fromEntries(
    Object.entries(existing ?? {}).filter(
      ([, entry]) => !/\/ai-utama\.[a-z0-9]+$/i.test(entry?.image ?? ""),
    ),
  );
}

export function mergeWarnaImages(
  existing: WarnaImages | null | undefined,
  previousFromSet: Record<string, string> | null | undefined,
  uploads: { warna: string; url: string }[],
): WarnaImages {
  const merged: WarnaImages = { ...(existing ?? {}) };
  const now = new Set(uploads.map((u) => u.warna));
  for (const [warna, url] of Object.entries(previousFromSet ?? {})) {
    if (!now.has(warna) && merged[warna]?.image === url) delete merged[warna];
  }
  for (const u of uploads) merged[u.warna] = { image: u.url };
  return merged;
}

export function deleteBlockReason(gen: { image_role: string; status: string }): string | null {
  if (gen.image_role === "utama") {
    return "Foto utama tidak bisa dihapus. Generate ulang saja kalau hasilnya kurang pas.";
  }
  if (gen.status === "queued" || gen.status === "processing") {
    return "Foto ini masih diproses. Tunggu selesai dulu.";
  }
  return null;
}

export function parseDeleteInput(raw: unknown): { generationId: string } {
  const input = (raw ?? {}) as Record<string, unknown>;
  const generationId = typeof input.generationId === "string" ? input.generationId.trim() : "";
  if (!generationId) throw new Error("generationId wajib diisi");
  return { generationId };
}

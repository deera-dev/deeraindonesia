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

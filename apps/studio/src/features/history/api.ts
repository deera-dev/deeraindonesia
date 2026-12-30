import { z } from "zod";
import { invokeAction } from "../../shared/lib/edgeFunction";
import { searchProducts } from "../generate/api";
import {
  type CollageResult,
  collageResultSchema,
  ensuredSetSchema,
  type GenerationSet,
  type GenerationSetPage,
  generationSetSchema,
  generationSetsResponseSchema,
  type LineupFinish,
  type LineupStartInput,
  lineupFinishSchema,
  lineupStartSchema,
  type PreviousPhoto,
  type ProductPhoto,
  type PublishImageIds,
  type PublishResult,
  previousPhotosSchema,
  productPhotoRowSchema,
  publishResultSchema,
  type StartedSet,
  startedSetSchema,
  type TransferResult,
  type TransferTarget,
  transferResultSchema,
  transferTargetsResponseSchema,
  type UngeneratedProduct,
  ungeneratedProductsResponseSchema,
} from "./schema";
import {
  type CollagePick,
  collectProductPhotos,
  PAGE_SIZE,
  type RegenerateBackground,
  sanitizeSearch,
  TRANSFER_SEARCH_LIMIT,
} from "./utils";

const generationSetResponseSchema = z.object({ set: generationSetSchema.nullable() });

const generationSetPageSchema = z.object({
  sets: generationSetsResponseSchema,
  total: z.number(),
});

export function fetchGenerationSets(params: {
  search: string;
  page: number;
}): Promise<GenerationSetPage> {
  return invokeAction(
    "studio-data",
    "generationSets",
    { search: sanitizeSearch(params.search), page: params.page, pageSize: PAGE_SIZE },
    generationSetPageSchema,
    "Riwayat generate gagal dimuat. Coba muat ulang halaman.",
  );
}

export async function fetchGenerationSet(id: string): Promise<GenerationSet | null> {
  const { set } = await invokeAction(
    "studio-data",
    "generationSet",
    { id },
    generationSetResponseSchema,
    "Hasil foto gagal dimuat. Coba muat ulang halaman.",
  );
  return set;
}

export function publishGenerationSet(input: {
  generationSetId: string;
  imageIds: PublishImageIds;
}): Promise<PublishResult> {
  return invokeAction(
    "studio-publish",
    "publish",
    input,
    publishResultSchema,
    "Gagal memasang di katalog. Coba lagi.",
  );
}

export function deleteGeneration(generationId: string): Promise<{ deleted: string }> {
  return invokeAction(
    "studio-publish",
    "deleteGeneration",
    { generationId },
    z.object({ deleted: z.string() }),
    "Gagal hapus foto. Coba lagi.",
  );
}

export function transferGenerationSet(input: {
  generationSetId: string;
  newKode: string;
}): Promise<TransferResult> {
  return invokeAction(
    "studio-publish",
    "transfer",
    input,
    transferResultSchema,
    "Gagal memindahkan set ke produk lain. Coba lagi.",
  );
}

export async function searchTransferTargets(
  search: string,
  excludeKode: string | null,
): Promise<TransferTarget[]> {
  const term = sanitizeSearch(search);
  if (!term) return [];
  const targets = await invokeAction(
    "studio-data",
    "transferTargets",
    { search: term, limit: TRANSFER_SEARCH_LIMIT + 1 },
    transferTargetsResponseSchema,
    "Daftar produk gagal dimuat. Coba lagi.",
  );
  return targets.filter((p) => p.kode !== excludeKode).slice(0, TRANSFER_SEARCH_LIMIT);
}

export function addSeriToSet(input: {
  setId: string;
  seriEntries: { warna: string; image: string }[];
  usePin?: boolean;
}): Promise<StartedSet> {
  return invokeAction(
    "studio-ai-image",
    "addSeri",
    input,
    startedSetSchema,
    "Warna seri gagal ditambahkan. Coba lagi.",
  );
}

export function regenerateGeneration(input: {
  generationId: string;
  note?: string;
  referenceImageUrls: string[];
  lockGarment?: boolean;
  background?: RegenerateBackground;
  usePin?: boolean;
}): Promise<StartedSet> {
  const { background, ...rest } = input;
  return invokeAction(
    "studio-ai-image",
    "regenerate",
    {
      ...rest,
      backgroundMode: background?.mode === "keep" ? undefined : background?.mode,
      backgroundPresetId: background?.mode === "preset" ? background.presetId : undefined,
    },
    startedSetSchema,
    "Foto gagal digenerate ulang. Coba lagi.",
  );
}

/** Asked apart from the set, so a server that doesn't keep earlier pictures only hides the button. */
export async function fetchPreviousPhotos(setId: string): Promise<PreviousPhoto[]> {
  const { photos } = await invokeAction(
    "studio-ai-image",
    "previousPhotos",
    { setId },
    previousPhotosSchema,
    "Versi sebelumnya gagal dimuat.",
  );
  return photos;
}

export async function restorePhoto(generationId: string): Promise<void> {
  await invokeAction(
    "studio-ai-image",
    "restorePhoto",
    { generationId },
    z.object({ generationId: z.string() }),
    "Foto gagal dibalikin. Coba lagi.",
  );
}

function sideFields(side: "left" | "right", pick: CollagePick) {
  return "generationId" in pick
    ? { [`${side}GenerationId`]: pick.generationId }
    : { [`${side}ImageUrl`]: pick.imageUrl };
}

export function createCollage(input: {
  setId: string;
  left: CollagePick;
  right: CollagePick;
  kode?: string;
  size?: string;
  showInfo: boolean;
}): Promise<CollageResult> {
  return invokeAction(
    "studio-template",
    "collage",
    {
      setId: input.setId,
      ...sideFields("left", input.left),
      ...sideFields("right", input.right),
      kode: input.kode,
      size: input.size,
      showInfo: input.showInfo,
    },
    collageResultSchema,
    "Kolase gagal dibuat. Coba lagi.",
  );
}

export async function fetchProductPhotos(kode: string): Promise<ProductPhoto[]> {
  const row = await invokeAction(
    "studio-data",
    "productPhotos",
    { kode },
    productPhotoRowSchema.nullable(),
    "Foto produk gagal dimuat. Coba lagi.",
  );
  return collectProductPhotos(row);
}

export function fetchUngeneratedProducts(): Promise<UngeneratedProduct[]> {
  return invokeAction(
    "studio-data",
    "ungeneratedProducts",
    {},
    ungeneratedProductsResponseSchema,
    "Daftar produk yang belum digenerate gagal dimuat.",
  );
}

export async function ensureProductSet(kode: string): Promise<string> {
  const set = await invokeAction(
    "studio-data",
    "ensureProductSet",
    { kode },
    ensuredSetSchema,
    "Gagal membuka produk. Coba lagi.",
  );
  return set.id;
}

export async function startLineup(input: LineupStartInput): Promise<string> {
  const result = await invokeAction(
    "studio-template",
    "lineupStart",
    { ...input, styleNote: input.styleNote?.trim() || undefined },
    lineupStartSchema,
    "Lineup warna gagal dimulai. Coba lagi.",
  );
  return result.requestId;
}

export function finishLineup(input: {
  setId: string;
  requestId: string;
  style: string;
}): Promise<LineupFinish> {
  return invokeAction(
    "studio-template",
    "lineupFinish",
    input,
    lineupFinishSchema,
    "Status lineup warna gagal dicek. Coba lagi.",
  );
}

export async function fetchProductColors(kode: string): Promise<string[]> {
  const products = await searchProducts(kode);
  return products.find((p) => p.kode === kode)?.warna ?? [];
}

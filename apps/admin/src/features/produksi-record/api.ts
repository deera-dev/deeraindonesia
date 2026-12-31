import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { deleteProductCascade } from "../produk/api";
import { seedHppTemplateBahan } from "../produksi-hpp/api";
import { createJahitCardsForBatch, renameJahitCardsForBatch } from "../produksi-jahit/api";
import { addCutToProduct, keepProduct, needsPutBack, putBack, readProduct } from "./productKeep";
import type {
  BatchEntry,
  BatchEntryInput,
  CreateBatchesResult,
  HppTemplate,
  KaryawanPotong,
  ProduksiBatch,
  SaveEntryResult,
  SharedBatchFields,
  UpdateBatchPayload,
  UpdateBatchResult,
} from "./schema";
import { PartialBatchError } from "./utils";

function produksi<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-produksi", action, input);
}

export const fetchBatches = () => produksi<ProduksiBatch[]>("batch-list");

export const fetchKaryawanPotong = () => produksi<KaryawanPotong[]>("batch-karyawan-potong");

export async function fetchHppTemplate(
  kodeProduk: string | null | undefined,
): Promise<HppTemplate | null> {
  if (!kodeProduk) return null;
  return produksi<HppTemplate | null>("batch-hpp-template", { kode: kodeProduk });
}

export const resyncBahanDipakai = (batch: ProduksiBatch) =>
  produksi<ProduksiBatch["bahan_dipakai"]>("batch-resync-bahan", { batch });

export async function deleteBatchAndProduct(batch: ProduksiBatch): Promise<void> {
  await deleteProductCascade(batch.kode_produk, "produksi");
}

async function saveEntry({
  kode,
  bahan,
  activeVariants,
  warnaList,
  sizes,
  totalKain,
  template,
  batchNo,
  tanggal,
  catatan,
  upahJahit,
  tukangPotongId,
  tukangPotongNama,
  bahanList,
  sampelId,
}: BatchEntry): Promise<SaveEntryResult> {
  const existing = await readProduct(kode);
  const kept = existing && keepProduct(existing, { bahan, activeVariants, warnaList, template });
  const data = await produksi<{ id: string } | null>("batch-create", {
    kode,
    bahan: kept ? kept.bahan : bahan,
    activeVariants: kept ? kept.variants : activeVariants,
    warnaList: kept ? kept.warna : warnaList,
    sizes,
    totalKain,
    template,
    batchNo,
    tanggal,
    catatan,
    upahJahit,
    tukangPotongId,
    tukangPotongNama,
    ...(sampelId ? { sampelId } : {}),
  });
  const lostPrice = kept && needsPutBack(kept, { template }) ? await putBack(kode, kept) : null;

  let jahitCardsError: unknown = null;
  try {
    await createJahitCardsForBatch({ batchId: data?.id ?? "", kode, sizes });
  } catch (err) {
    jahitCardsError = err;
    console.warn("createJahitCardsForBatch error:", err);
  }

  if (bahanList?.length) {
    try {
      await seedHppTemplateBahan(kode, bahanList);
    } catch (err) {
      console.warn("seedHppTemplateBahan error:", err);
    }
  }

  return { jahitCardsError, lostPrice };
}

/** One by one; when one fails, the error says which ones are already saved. */
async function saveEntries(entries: BatchEntry[]): Promise<CreateBatchesResult> {
  const failures: string[] = [];
  const lost: string[] = [];
  const result = () => ({ failures, ...(lost.length > 0 ? { lostPrices: lost } : {}) });
  for (const [i, entry] of entries.entries()) {
    try {
      const { jahitCardsError, lostPrice } = await saveEntry(entry);
      if (jahitCardsError) failures.push(entry.kode);
      if (lostPrice) lost.push(lostPrice);
    } catch (err) {
      throw new PartialBatchError(err, i, result());
    }
  }
  return result();
}

export async function createBatches(
  entries: BatchEntryInput[],
  shared: SharedBatchFields,
): Promise<CreateBatchesResult> {
  try {
    return await saveEntries(entries.map((entry) => ({ ...entry, ...shared })));
  } catch (err) {
    throw err instanceof PartialBatchError && err.saved === 0 ? err.reason : err;
  }
}

export async function updateBatch(
  payload: UpdateBatchPayload,
  extraEntries?: BatchEntryInput[] | null,
  shared?: SharedBatchFields,
): Promise<UpdateBatchResult> {
  const {
    initial,
    kode,
    tanggal,
    totalKain,
    sizes,
    bahanDipakai,
    batchNo,
    catatan,
    upahJahit,
    tukangPotongId,
    tukangPotongNama,
  } = payload;
  const kodeChanged = kode !== initial.kode_produk;

  await produksi("batch-update", {
    initial: { id: initial.id, kode_produk: initial.kode_produk },
    kode,
    tanggal,
    totalKain,
    sizes,
    bahanDipakai,
    batchNo,
    catatan,
    upahJahit,
    tukangPotongId,
    tukangPotongNama,
  });

  try {
    await addCutToProduct(kode, sizes);
  } catch (err) {
    console.warn("addCutToProduct error:", err);
  }

  let jahitCardsError: unknown = null;
  try {
    await createJahitCardsForBatch({ batchId: initial.id, kode, sizes });
  } catch (err) {
    jahitCardsError = err;
    console.warn("createJahitCardsForBatch error:", err);
  }

  if (kodeChanged) {
    renameJahitCardsForBatch({ batchId: initial.id, kode }).catch((err: unknown) =>
      console.warn("renameJahitCardsForBatch error:", err),
    );
  }

  const sharedFields: SharedBatchFields = { batchNo, tanggal, ...shared };
  try {
    const { failures: extraFailures, lostPrices } = await saveEntries(
      (extraEntries ?? []).map((entry) => ({ ...entry, ...sharedFields })),
    );
    return { jahitCardsError, extraFailures, lostPrices };
  } catch (err) {
    if (jahitCardsError && err instanceof PartialBatchError) err.result.failures.unshift(kode);
    throw err;
  }
}

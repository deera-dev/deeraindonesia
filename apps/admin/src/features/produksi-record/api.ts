import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { deleteProductCascade } from "../produk/api";
import { seedHppTemplateBahan } from "../produksi-hpp/api";
import { createJahitCardsForBatch, renameJahitCardsForBatch } from "../produksi-jahit/api";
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
  nama,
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
  const data = await produksi<{ id: string } | null>("batch-create", {
    kode,
    nama,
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
    ...(sampelId ? { sampelId } : {}),
  });

  let jahitCardsError: unknown = null;
  try {
    await createJahitCardsForBatch({ batchId: data?.id ?? "", kode, nama, sizes });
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

  return { jahitCardsError };
}

export async function createBatches(
  entries: BatchEntryInput[],
  shared: SharedBatchFields,
): Promise<CreateBatchesResult> {
  const failures: string[] = [];
  for (const entry of entries) {
    const { jahitCardsError } = await saveEntry({ ...entry, ...shared });
    if (jahitCardsError) failures.push(entry.kode);
  }
  return { failures };
}

export async function updateBatch(
  payload: UpdateBatchPayload,
  extraEntries?: BatchEntryInput[] | null,
  shared?: SharedBatchFields,
): Promise<UpdateBatchResult> {
  const {
    initial,
    kode,
    nama,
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
    nama,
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

  let jahitCardsError: unknown = null;
  try {
    await createJahitCardsForBatch({ batchId: initial.id, kode, nama, sizes });
  } catch (err) {
    jahitCardsError = err;
    console.warn("createJahitCardsForBatch error:", err);
  }

  if (kodeChanged) {
    renameJahitCardsForBatch({ batchId: initial.id, kode, nama }).catch((err: unknown) =>
      console.warn("renameJahitCardsForBatch error:", err),
    );
  }

  const extraFailures: string[] = [];
  const sharedFields: SharedBatchFields = { batchNo, tanggal, ...shared };
  for (const entry of extraEntries ?? []) {
    const { jahitCardsError: extraErr } = await saveEntry({ ...entry, ...sharedFields });
    if (extraErr) extraFailures.push(entry.kode);
  }

  return { jahitCardsError, extraFailures };
}

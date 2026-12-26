import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { uploadMedia } from "@deera/shared/lib/mediaUpload";
import {
  type KodeBelumKePasarMap,
  type ProducedByKodeMap,
  type ProductAchievementRow,
  type ProductBadgeHistoryRow,
  type ProductBadgeMap,
  type ProductBadgeReasonRow,
  type ProductPriceHistoryRow,
  type SalesByKodeMap,
  type SalesDetailRow,
  type SaveProductParams,
  type SaveProductPayload,
  type SoldQtyMap,
  type StokMap,
  type StokWarnaByKodeMap,
  saveProductInputSchema,
} from "./schema";

function produk<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("produk-crud", action, input);
}

export const fetchStokMap = () => produk<StokMap>("stock-summary");

export const fetchSoldQtyMap = () => produk<SoldQtyMap>("sold-qty");

export const fetchKodeBelumKePasar = () => produk<KodeBelumKePasarMap>("belum-ke-pasar");

export const fetchProductBadges = (days = 30) => produk<ProductBadgeMap>("badges", { days });

export type KolaseByKode = Record<string, { image: string; thumb: string }>;

export const fetchKolaseByKode = () => produk<KolaseByKode>("kolase");

export const fetchProductPriceHistory = (kode: string) =>
  produk<ProductPriceHistoryRow[]>("price-history", { kode });

export const fetchProductAchievements = (kode: string) =>
  produk<ProductAchievementRow[]>("achievements", { kode });

export const fetchProductBadgeReason = (kode: string) =>
  produk<ProductBadgeReasonRow | null>("badge-reason", { kode });

export const fetchProductBadgeHistory = (kode: string) =>
  produk<ProductBadgeHistoryRow[]>("badge-history", { kode });

export const fetchStokWarnaByKode = (kode: string) =>
  produk<StokWarnaByKodeMap>("stok-warna-by-kode", { kode });

export const fetchSalesByKode = (kode: string) => produk<SalesByKodeMap>("sales-by-kode", { kode });

export interface ReturRow {
  id: string;
  items: unknown;
}

export const fetchReturRows = (kode?: string | null) =>
  produk<ReturRow[]>("retur-rows", { kode: kode ?? null });

export const fetchDikirimByKode = (kode: string) =>
  produk<SalesByKodeMap>("dikirim-by-kode", { kode });

export const fetchSalesDetailByKode = (kode: string) =>
  produk<SalesDetailRow[]>("sales-detail", { kode });

export const fetchProducedByKode = (kode: string) =>
  produk<ProducedByKodeMap>("produced-by-kode", { kode });

export async function saveProduct({
  isEdit,
  originalKode,
  finalKode,
  fields,
  mainImage,
  seriWarnaImage,
  videoFile,
  detailImages,
  warna,
  warnaRenames = [],
  activeSet,
  hargaMap,
}: SaveProductParams): Promise<SaveProductPayload> {
  const mainUrl = mainImage
    ? mainImage.type === "url"
      ? (mainImage.url ?? null)
      : (await uploadMedia(mainImage.file!, { kind: "image" })).url
    : null;
  const seriWarnaUrl = seriWarnaImage
    ? seriWarnaImage.type === "url"
      ? (seriWarnaImage.url ?? null)
      : (await uploadMedia(seriWarnaImage.file!, { kind: "image" })).url
    : null;
  const videoUrl = videoFile
    ? videoFile.type === "url"
      ? (videoFile.url ?? null)
      : (await uploadMedia(videoFile.file!, { kind: "video" })).url
    : null;
  const detailUrls: string[] = await Promise.all(
    detailImages.map((img) =>
      img.type === "url" ? img.url! : uploadMedia(img.file!, { kind: "image" }).then((r) => r.url),
    ),
  );

  const variants = SIZE_PRESETS.filter((p: { size: string }) => activeSet.has(p.size)).map(
    (p: { size: string; ld: number; pb: number }) => ({
      size: p.size,
      ld: p.ld,
      pb: p.pb,
      harga: parseInt(hargaMap[p.size] ?? "0") || 0,
    }),
  );

  const payload: SaveProductPayload = {
    kode: finalKode,
    nama: fields.nama.trim(),
    image: mainUrl,
    seri_warna: seriWarnaUrl,
    video: videoUrl,
    detail: detailUrls,
    bahan: fields.bahan.trim(),
    variants,
    hpp: parseInt(fields.hpp.replace(/\D/g, "")) || 0,
    warna,
  };

  // Tulis DB-nya (products + stok_warna baru/orphan + product_history +
  // rename warna) sekarang 1 panggilan atomik lewat RPC save_product
  // (supabase/migrations/20261120_save_product_delete_product_cascade.sql)
  // — dulu ini 4-6 panggilan supabase.from() berurutan tanpa transaction.
  // stokWarnaMap TIDAK dikirim lagi — RPC baca state stok_warna LANGSUNG
  // dari tabel di dalam transaction yang sama, bukan percaya snapshot
  // client yang bisa basi.
  const input = saveProductInputSchema.parse({
    isEdit,
    originalKode: originalKode || null,
    finalKode,
    nama: payload.nama,
    image: payload.image,
    seriWarna: payload.seri_warna,
    video: payload.video,
    detail: payload.detail,
    bahan: payload.bahan,
    variants: payload.variants,
    hpp: payload.hpp,
    warna: payload.warna,
    warnaRenames,
  });

  await invokeEdgeFunction("produk-crud", "save", input);

  return payload;
}

// sumber opsional — marker "Dari: produksi" di history waktu dipanggil
// dari produksi-record/api.js (hapus batch sekaligus produknya), lihat
// supabase/migrations/20261120_delete_product_cascade_sumber.sql.
export async function deleteProductCascade(kode: string, sumber?: string | null): Promise<void> {
  await invokeEdgeFunction("produk-crud", "delete", { kode, sumber: sumber ?? null });
}

export async function toggleProductDiscontinued(
  kode: string,
  discontinued: boolean,
  productMeta?: { nama?: string | null } | null,
): Promise<void> {
  await produk("toggle-discontinued", { kode, discontinued, nama: productMeta?.nama ?? null });
}

export interface StokWarnaLokasiRow {
  warna: string;
  gudang: number;
  cideng: number;
  tegalgubug: number;
  ngorder: number;
  updated_at?: string | null;
}

export interface KoreksiStokChange {
  warna: string;
  location: "gudang" | "cideng" | "tegalgubug" | "ngorder";
  from: number;
  to: number;
}

export const fetchStokWarnaRows = (kode: string, size: string) =>
  produk<StokWarnaLokasiRow[]>("stok-warna-rows", { kode, size });

export interface ExpectedStokRow {
  kode: string;
  size: string;
  warna: string;
  expected_qty: number | null;
}

export type VariantQtyMap = Record<string, Record<string, Record<string, number>>>;

export interface PolaBukuPotongan {
  expectedRows: ExpectedStokRow[];
  soldMap: VariantQtyMap;
  dikirimMap: VariantQtyMap;
}

export const fetchPolaBukuPotongan = (kode?: string | null) =>
  produk<PolaBukuPotongan>("pola-buku-potongan", { kode: kode ?? null });

export async function applyKoreksiStok({
  kode,
  size,
  rows,
  changes,
  productMeta,
  sumber,
}: {
  kode: string;
  size: string;
  rows: StokWarnaLokasiRow[] | null | undefined;
  changes: KoreksiStokChange[];
  productMeta?: { nama?: string | null } | null;
  sumber?: string | null;
}): Promise<void> {
  if (!changes?.length) return;
  await produk("koreksi-stok", {
    kode,
    size,
    rows: rows ?? [],
    changes,
    nama: productMeta?.nama ?? null,
    sumber: sumber ?? null,
  });
}

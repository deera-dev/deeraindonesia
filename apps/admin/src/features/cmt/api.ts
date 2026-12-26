import { displayName } from "@deera/shared/features/auth/api";
import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type {
  BahanKirimItem,
  CmtFullKirimRow,
  CmtJahitKirimRow,
  CmtKasbonRow,
  CmtSetoranFullRow,
  CmtVendor,
  JahitCardAvailable,
  SetoranFullItem,
} from "./schema";
import { groupCardsByKodeSizeWarna, mergeCmtVendors } from "./utils";

function cmt<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-cmt", action, input);
}

export function generateKirimNo(): string {
  const now = new Date();
  const d = now.toISOString().split("T")[0]!.replace(/-/g, "");
  const rand = Math.floor(Math.random() * 900 + 100);
  return `CMT-${d}-${rand}`;
}

export async function fetchCmtJahitKirim(): Promise<CmtJahitKirimRow[]> {
  return cmt("jahit-kirim");
}

export async function fetchAvailablePotonganByKode(
  kode: string | null | undefined,
): Promise<JahitCardAvailable[]> {
  if (!kode) return [];
  return cmt("available-potongan", { kode });
}

export async function updateHargaUpahKirim({
  kirimNo,
  hargaUpah,
}: {
  kirimNo: string;
  hargaUpah: number | string;
}): Promise<void> {
  await cmt("update-harga-upah", { kirimNo, hargaUpah });
}

export async function createKirimCmtJahit({
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  hargaUpah,
  cards,
  catatan,
}: {
  namaVendor: string;
  tanggalKirim: string;
  estimasiSelesai?: string | null;
  hargaUpah?: number | string;
  cards: JahitCardAvailable[];
  catatan?: string | null;
}): Promise<{ kirim_no: string }> {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!cards?.length) throw new Error("Tambahkan minimal 1 produk.");

  return cmt("create-kirim", {
    kirimNo: generateKirimNo(),
    namaVendor,
    tanggalKirim,
    estimasiSelesai,
    hargaUpah,
    catatan,
    groups: groupCardsByKodeSizeWarna(cards),
  });
}

export async function setorKirimCmtJahit({
  kirimNo,
  tanggalSetor,
  itemsSetor,
  catatan,
}: {
  kirimNo: string;
  tanggalSetor: string;
  itemsSetor: Array<{ id: string; qtySetor: number | string }>;
  catatan?: string | null;
}): Promise<void> {
  if (!itemsSetor?.length) throw new Error("Tidak ada baris untuk disetor.");
  await cmt("setor-kirim", { kirimNo, tanggalSetor, itemsSetor, catatan });
}

export async function updateQtyKirimCmtJahitRows({
  kirimNo,
  items,
}: {
  kirimNo: string;
  items: Array<{ id: string; qty: number | string }>;
}): Promise<void> {
  if (!items?.length) return;
  await cmt("update-qty", { kirimNo, items });
}

export async function resyncKirimQtyFromCards(
  kirimIds: Array<string | null | undefined> | null | undefined,
): Promise<void> {
  await cmt("resync-qty", { kirimIds: [...new Set(kirimIds ?? [])] });
}

export async function batalKirimCmtJahit({
  kirimNo,
  ids,
}: {
  kirimNo: string;
  ids: string[];
}): Promise<void> {
  if (!ids?.length) return;
  await cmt("batal-kirim", { kirimNo, ids });
}

export async function fetchCmtSetoranFull(): Promise<CmtSetoranFullRow[]> {
  return cmt("setoran-full");
}

export async function createSetoranFull({
  namaVendor,
  kodeProduk,
  namaProduk,
  tanggalSetor,
  items,
  hargaUpah,
  catatan,
}: {
  namaVendor: string;
  kodeProduk: string;
  namaProduk?: string | null;
  tanggalSetor: string;
  items: SetoranFullItem[];
  hargaUpah?: number | string;
  catatan?: string | null;
}): Promise<CmtSetoranFullRow> {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!kodeProduk?.trim()) throw new Error("Kode produk wajib diisi.");
  const cleanItems = (items ?? []).filter((it) => it.size && Number(it.qty) > 0);
  if (!cleanItems.length) throw new Error("Isi minimal 1 baris size/warna dengan qty > 0.");

  return cmt("create-setoran-full", {
    namaVendor,
    kodeProduk,
    namaProduk,
    tanggalSetor,
    items: cleanItems,
    hargaUpah,
    catatan,
  });
}

export async function fetchCmtFullKirim(): Promise<CmtFullKirimRow[]> {
  return cmt("full-kirim");
}

export async function createCmtFullKirim({
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  bahan,
  catatan,
}: {
  namaVendor: string;
  tanggalKirim: string;
  estimasiSelesai?: string | null;
  bahan: BahanKirimItem[];
  catatan?: string | null;
}): Promise<CmtFullKirimRow> {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!(bahan ?? []).some((b) => b.nama_bahan?.trim() && Number(b.jumlah) > 0)) {
    throw new Error("Isi minimal 1 bahan dengan jumlah > 0.");
  }
  return cmt("create-full-kirim", { namaVendor, tanggalKirim, estimasiSelesai, bahan, catatan });
}

export async function deleteCmtFullKirim(id: string): Promise<void> {
  await cmt("delete-full-kirim", { id });
}

type AuthUser = Parameters<typeof displayName>[0];

export async function fetchCmtKasbon(): Promise<CmtKasbonRow[]> {
  return cmt("kasbon");
}

export async function createCmtKasbon({
  namaVendor,
  tanggal,
  jumlah,
  keterangan,
}: {
  namaVendor: string;
  tanggal?: string | null;
  jumlah: number | string;
  keterangan?: string | null;
  user?: AuthUser;
}): Promise<CmtKasbonRow> {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if ((Number(jumlah) || 0) <= 0) throw new Error("Jumlah kasbon harus lebih dari 0.");
  return cmt("create-kasbon", { namaVendor, tanggal, jumlah, keterangan });
}

export async function deleteCmtKasbon(id: string): Promise<void> {
  await cmt("delete-kasbon", { id });
}

export async function fetchGajiCmtFinalizedIds(): Promise<string[]> {
  return cmt("gaji-finalized-ids");
}

export async function tandaiCmtJahitDibayarLangsung({
  kirimNo,
  namaVendor,
  ids,
  totalModal,
}: {
  kirimNo: string;
  namaVendor: string;
  ids: string[];
  totalModal: number | string;
  user?: AuthUser;
}): Promise<{ kasbonDipakai: number; totalBersih: number }> {
  if (!ids?.length) throw new Error("Tidak ada baris untuk ditandai dibayar.");
  return cmt("dibayar-langsung", { kirimNo, namaVendor, ids, totalModal });
}

export async function fetchCmtVendors(): Promise<CmtVendor[]> {
  const { saved, rows } = await cmt<{
    saved: Array<{ nama: string; lokasi?: string | null }>;
    rows: Array<{ nama_vendor: string; harga_upah?: number | null; created_at?: string | null }>;
  }>("vendor-sources");
  return mergeCmtVendors(
    saved,
    rows.map((r) => r.nama_vendor),
    rows,
  );
}

export async function saveCmtVendor({
  nama,
  lokasi,
}: {
  nama?: string | null;
  lokasi?: string | null;
}): Promise<void> {
  if (!nama?.trim()) return;
  await cmt("save-vendor", lokasi === undefined ? { nama } : { nama, lokasi });
}

export async function updateKirimCmtJahit({
  kirimNo,
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  catatan,
}: {
  kirimNo: string;
  namaVendor: string;
  tanggalKirim: string;
  estimasiSelesai?: string | null;
  catatan?: string | null;
}): Promise<void> {
  if (!kirimNo) throw new Error("No kirim tidak ada.");
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!tanggalKirim) throw new Error("Tanggal kirim wajib diisi.");
  await cmt("update-kirim", { kirimNo, namaVendor, tanggalKirim, estimasiSelesai, catatan });
}

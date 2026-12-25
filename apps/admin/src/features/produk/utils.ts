import { cldUrl } from "@deera/shared/lib/cloudinary";
import {
  compressImageIfNeeded,
  MAX_IMAGE_MB,
  overSizeImageNotice,
} from "@deera/shared/lib/mediaUpload";
import { generateWABulkText, generateWAText } from "@deera/shared/lib/waFormat";
import type {
  ExpectedStokRow,
  KolaseByKode,
  KoreksiStokChange,
  StokWarnaLokasiRow,
  VariantQtyMap,
} from "./api";

let shareInFlight = false;
let shareInFlightTimer: ReturnType<typeof setTimeout> | null = null;

export function fmtTanggal(dateStr?: string | null): string {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtWaktu(iso?: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function fetchWithTimeout(url: string, ms = 1500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export interface ShareableProduct {
  kode: string;
  nama?: string;
  seri_warna?: string | null;
  image?: string | null;
  video?: string | null;
}

export async function shareProductViaWA(product: ShareableProduct) {
  if (shareInFlight) {
    return { method: "busy" };
  }
  shareInFlight = true;
  clearTimeout(shareInFlightTimer!);
  shareInFlightTimer = setTimeout(() => {
    shareInFlight = false;
  }, 8000);
  try {
    const text = generateWAText(product);

    if (!navigator.share) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return { method: "wa-link" };
    }

    let candidate: { url: string; kind: "image" | "video"; suffix: string } | null = null;
    if (product.seri_warna) {
      candidate = {
        url: cldUrl(product.seri_warna, { width: 1080 }),
        kind: "image",
        suffix: "-seri-warna",
      };
    } else if (product.image) {
      candidate = { url: cldUrl(product.image, { width: 1080 }), kind: "image", suffix: "" };
    } else if (product.video) {
      candidate = { url: product.video, kind: "video", suffix: "" };
    }

    const files: File[] = [];
    if (candidate) {
      try {
        const res = await fetchWithTimeout(candidate.url, candidate.kind === "video" ? 2500 : 1500);
        if (res.ok) {
          const blob = await res.blob();
          const ext =
            candidate.kind === "video"
              ? blob.type.includes("quicktime")
                ? "mov"
                : "mp4"
              : blob.type.includes("webp")
                ? "webp"
                : "jpg";
          files.push(
            new File([blob], `${product.kode}${candidate.suffix}.${ext}`, { type: blob.type }),
          );
        }
      } catch {}
    }

    if (files.length > 0 && navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files, text });
        return { method: "share-file" };
      } catch (err) {
        const e = err as { name?: string };
        if (e?.name === "AbortError" || e?.name === "InvalidStateError")
          return { method: "aborted" };
      }
    }

    try {
      await navigator.share({ text });
      return { method: "share-text" };
    } catch (err) {
      const e = err as { name?: string };
      if (e?.name === "AbortError" || e?.name === "InvalidStateError") return { method: "aborted" };
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    return { method: "wa-link" };
  } finally {
    clearTimeout(shareInFlightTimer!);
    shareInFlight = false;
  }
}

export async function fetchKolaseFile(
  kode: string,
  kolase: { image?: string | null; thumb?: string | null } | null | undefined,
): Promise<{ blob: Blob; fileName: string } | null> {
  const urls = [kolase?.image, kolase?.thumb].filter((u): u is string => !!u);
  for (const url of [...new Set(urls)]) {
    try {
      const res = await fetchWithTimeout(url, 20000);
      if (!res.ok) continue;
      const blob = await res.blob();
      const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
      return { blob, fileName: `${kode}-kolase.${ext}` };
    } catch {}
  }
  return null;
}

interface ShareCandidate {
  url: string;
  suffix: string;
  ms: number;
}

export function bulkShareCandidates(
  product: ShareableProduct,
  kolase: { thumb?: string | null } | null | undefined,
): ShareCandidate[] {
  const list: ShareCandidate[] = [];
  if (kolase?.thumb) list.push({ url: kolase.thumb, suffix: "-kolase", ms: 3000 });
  if (product.seri_warna) {
    list.push({
      url: cldUrl(product.seri_warna, { width: 1080 }),
      suffix: "-seri-warna",
      ms: 1500,
    });
  } else if (product.image) {
    list.push({ url: cldUrl(product.image, { width: 1080 }), suffix: "", ms: 1500 });
  }
  return list;
}

async function fetchShareFile(kode: string, { url, suffix, ms }: ShareCandidate): Promise<File> {
  const res = await fetchWithTimeout(url, ms);
  if (!res.ok) throw new Error("fetch gagal");
  const blob = await res.blob();
  const ext = blob.type.includes("webp") ? "webp" : blob.type.includes("png") ? "png" : "jpg";
  return new File([blob], `${kode}${suffix}.${ext}`, { type: blob.type });
}

async function fetchFirstFile(kode: string, candidates: ShareCandidate[]): Promise<File> {
  const results = await Promise.allSettled(candidates.map((c) => fetchShareFile(kode, c)));
  const hit = results.find((r): r is PromiseFulfilledResult<File> => r.status === "fulfilled");
  if (!hit) throw new Error("fetch gagal");
  return hit.value;
}

export async function shareProductsViaWA(
  products: ShareableProduct[],
  { kolaseByKode = {} }: { kolaseByKode?: KolaseByKode } = {},
) {
  if (shareInFlight) {
    return { method: "busy" };
  }
  shareInFlight = true;
  clearTimeout(shareInFlightTimer!);
  shareInFlightTimer = setTimeout(() => {
    shareInFlight = false;
  }, 8000);
  try {
    const list = products ?? [];
    const text = generateWABulkText(list);

    if (!navigator.share) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      return { method: "wa-link" };
    }

    const jobs = list
      .map((p) => ({ p, candidates: bulkShareCandidates(p, kolaseByKode[p.kode]) }))
      .filter((j) => j.candidates.length > 0);

    const results = await Promise.allSettled(
      jobs.map(({ p, candidates }) => fetchFirstFile(p.kode, candidates)),
    );
    const files = results
      .filter((r): r is PromiseFulfilledResult<File> => r.status === "fulfilled")
      .map((r) => r.value);

    if (files.length > 0 && navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files, text });
        return { method: "share-file", fileCount: files.length };
      } catch (err) {
        const e = err as { name?: string };
        if (e?.name === "AbortError" || e?.name === "InvalidStateError")
          return { method: "aborted" };
      }
    }

    try {
      await navigator.share({ text });
      return { method: "share-text" };
    } catch (err) {
      const e = err as { name?: string };
      if (e?.name === "AbortError" || e?.name === "InvalidStateError") return { method: "aborted" };
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    return { method: "wa-link" };
  } finally {
    clearTimeout(shareInFlightTimer!);
    shareInFlight = false;
  }
}

export interface ProcessImageResult {
  type: "file";
  file: File;
  preview: string;
  status: "done";
  originalSizeMB: number;
  compressedSizeMB: number;
  compressed: boolean;
}

export async function processImageFile(
  file: File,
  {
    onNotice,
    onError,
  }: { onNotice?: (notice: string) => void; onError?: (msg: string) => void } = {},
): Promise<ProcessImageResult | null> {
  const preview = URL.createObjectURL(file);
  const originalSizeMB = file.size / (1024 * 1024);

  if (originalSizeMB <= MAX_IMAGE_MB) {
    return {
      type: "file",
      file,
      preview,
      status: "done",
      originalSizeMB,
      compressedSizeMB: originalSizeMB,
      compressed: false,
    };
  }

  onNotice?.(overSizeImageNotice());
  try {
    const result = await compressImageIfNeeded(file);
    if (result.stillTooBig) {
      onError?.(
        `Gambar masih melebihi batas maksimum ${MAX_IMAGE_MB} MB setelah dikompresi. Silakan gunakan gambar dengan ukuran yang lebih kecil.`,
      );
      return null;
    }
    return {
      type: "file",
      file: result.file,
      preview,
      status: "done",
      originalSizeMB: result.originalSizeMB,
      compressedSizeMB: result.compressedSizeMB,
      compressed: result.compressed,
    };
  } catch (err) {
    console.error("[processImageFile] gagal kompres gambar:", err);
    onError?.("Gagal memproses gambar. Coba gambar lain.");
    return null;
  }
}

interface ProductForFilter {
  kode: string;
  nama?: string | null;
  bahan?: string | null;
  variants?: Array<{ size: string; harga: number }>;
  warna?: string[];
  hpp?: number | null;
  created_at?: string;
  discontinued?: boolean;
  image?: string | null;
  seri_warna?: string | null;
}

type StokTotalRow = { gudang?: number; cideng?: number; tegalgubug?: number; ngorder?: number };

function totalStok(s: StokTotalRow | undefined): number {
  if (!s) return 0;
  return (s.gudang ?? 0) + (s.cideng ?? 0) + (s.tegalgubug ?? 0) + (s.ngorder ?? 0);
}

export interface BulkFilter {
  sort: string;
  stokStatus: string;
  lokasi: string;
  size: string;
  foto: string;
  statusProduk: string;
}

export const DEFAULT_BULK_FILTER: BulkFilter = {
  sort: "terbaru",
  stokStatus: "semua",
  lokasi: "semua",
  size: "",
  foto: "semua",
  statusProduk: "aktif",
};

export function countActiveBulkFilters(filter: Partial<BulkFilter> | null | undefined): number {
  return (["stokStatus", "lokasi", "size", "foto", "statusProduk"] as const).filter(
    (k) => (filter?.[k] ?? DEFAULT_BULK_FILTER[k]) !== DEFAULT_BULK_FILTER[k],
  ).length;
}

export function filterAndSortBulkProducts<T extends ProductForFilter>(
  products: T[] | null | undefined,
  filter: Partial<BulkFilter> | null | undefined,
  {
    kolaseByKode = {},
    stokMap = {},
    soldQtyMap = {},
    search = "",
  }: {
    kolaseByKode?: KolaseByKode;
    stokMap?: Record<string, StokTotalRow>;
    soldQtyMap?: Record<string, number>;
    search?: string;
  } = {},
): T[] {
  const f = { ...DEFAULT_BULK_FILTER, ...filter };
  const sorted = filterAndSortProducts(
    products,
    {
      ...f,
      warna: "",
      hargaMin: "",
      hargaMax: "",
      hppMin: "",
      hppMax: "",
      belumKePasar: "semua",
    },
    { stokMap, soldQtyMap, search },
  );
  if (f.foto === "semua") return sorted;
  return sorted.filter((p) => {
    const kolase = !!kolaseByKode[p.kode];
    const adaFoto = kolase || !!p.image || !!p.seri_warna;
    if (f.foto === "kolase") return kolase;
    if (f.foto === "tanpa-kolase") return !kolase;
    if (f.foto === "ada-foto") return adaFoto;
    if (f.foto === "tanpa-foto") return !adaFoto;
    return true;
  });
}

export function filterAndSortProducts<T extends ProductForFilter>(
  products: T[] | null | undefined,
  filter: {
    hargaMin: string;
    hargaMax: string;
    hppMin: string;
    hppMax: string;
    size: string;
    warna: string;
    stokStatus: string;
    lokasi: string;
    sort: string;
    statusProduk?: string;
    belumKePasar?: string;
  },
  {
    stokMap = {},
    soldQtyMap = {},
    search = "",
    belumKePasarMap = {},
  }: {
    stokMap?: Record<string, StokTotalRow>;
    soldQtyMap?: Record<string, number>;
    search?: string;
    belumKePasarMap?: Record<string, string[]>;
  } = {},
): T[] {
  const q = search.trim().toLowerCase();
  const hargaMin = filter.hargaMin === "" ? null : Number(filter.hargaMin);
  const hargaMax = filter.hargaMax === "" ? null : Number(filter.hargaMax);
  const hppMin = filter.hppMin === "" ? null : Number(filter.hppMin);
  const hppMax = filter.hppMax === "" ? null : Number(filter.hppMax);

  const filtered = (products ?? []).filter((p) => {
    const statusProduk = filter.statusProduk ?? "aktif";
    if (statusProduk === "aktif" && p.discontinued) return false;
    if (statusProduk === "nonaktif" && !p.discontinued) return false;

    if (q) {
      const matchSearch =
        p.kode.toLowerCase().includes(q) ||
        (p.nama ?? "").toLowerCase().includes(q) ||
        (p.bahan ?? "").toLowerCase().includes(q);
      if (!matchSearch) return false;
    }

    if (filter.size) {
      const variantSizes = (p.variants ?? []).map((v) => v.size);
      if (!variantSizes.includes(filter.size)) return false;
    }

    if (filter.warna) {
      const productWarna = p.warna ?? [];
      if (!productWarna.includes(filter.warna)) return false;
    }

    const s = stokMap[p.kode] ?? { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
    const total = (s.gudang ?? 0) + (s.cideng ?? 0) + (s.tegalgubug ?? 0) + (s.ngorder ?? 0);

    if (filter.stokStatus === "habis" && total > 0) return false;
    if (filter.stokStatus === "ada" && total === 0) return false;

    if (
      filter.lokasi &&
      filter.lokasi !== "semua" &&
      !((s[filter.lokasi as keyof typeof s] ?? 0) > 0)
    ) {
      return false;
    }

    if (filter.belumKePasar && filter.belumKePasar !== "semua") {
      const belum = belumKePasarMap[p.kode] ?? [];
      if (!belum.includes(filter.belumKePasar)) return false;
    }

    if (hargaMin !== null || hargaMax !== null) {
      const hargaList = (p.variants ?? []).map((v) => Number(v.harga) || 0);
      const matchHarga = hargaList.some(
        (h) => (hargaMin === null || h >= hargaMin) && (hargaMax === null || h <= hargaMax),
      );
      if (!matchHarga) return false;
    }

    if (hppMin !== null || hppMax !== null) {
      const hpp = Number(p.hpp) || 0;
      if (hppMin !== null && hpp < hppMin) return false;
      if (hppMax !== null && hpp > hppMax) return false;
    }

    return true;
  });

  const byNama = (a: T, b: T) =>
    (a.nama ?? "").localeCompare(b.nama ?? "", "id", { sensitivity: "base" });
  const byTanggal = (a: T, b: T) => (a.created_at ?? "").localeCompare(b.created_at ?? "");
  const byTerlaris = (a: T, b: T) => (soldQtyMap[a.kode] ?? 0) - (soldQtyMap[b.kode] ?? 0);
  const byStok = (a: T, b: T) => totalStok(stokMap[a.kode]) - totalStok(stokMap[b.kode]);
  const byTerbaruThenNama = (a: T, b: T) => {
    const d = -byTanggal(a, b);
    return d !== 0 ? d : byNama(a, b);
  };

  switch (filter.sort) {
    case "terlama":
      return [...filtered].sort(byTanggal);
    case "terlaris":
      return [...filtered].sort((a, b) => -byTerlaris(a, b));
    case "paling-sedikit":
      return [...filtered].sort(byTerlaris);
    case "stok-terbanyak":
      return [...filtered].sort((a, b) => -byStok(a, b) || byNama(a, b));
    case "stok-sedikit":
      return [...filtered].sort((a, b) => byStok(a, b) || byNama(a, b));
    case "nama-az":
      return [...filtered].sort(byNama);
    case "nama-za":
      return [...filtered].sort((a, b) => -byNama(a, b));
    case "terbaru":
    default:
      return [...filtered].sort(byTerbaruThenNama);
  }
}

export interface BadgeMeta {
  label: string;
  hint: string;
  border: string;
  bg: string;
  icon: string;
  tier: string;
  frame: string;
}

export const BADGE_META: Record<string, BadgeMeta> = {
  terlaris: {
    label: "Terlaris",
    hint: "Penjualan terbanyak",
    border: "border-amber-500",
    bg: "bg-amber-500",
    icon: "M2 5l3 12h14l3-12-5.5 4.5L12 3 7.5 9.5 2 5zM5 21h14",
    tier: "Mythic",
    frame: "rar rar-mythic",
  },
  cepat_habis: {
    label: "Cepat Habis",
    hint: "Paling cepat terjual sampai habis",
    border: "border-sky-500",
    bg: "bg-sky-500",
    icon: "M13 2L4 14h6l-1 8 9-12h-6l1-8z",
    tier: "Epic",
    frame: "rar rar-epic",
  },
  paling_untung: {
    label: "Paling Untung",
    hint: "Total margin terbesar",
    border: "border-emerald-500",
    bg: "bg-emerald-500",
    icon: "M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
    tier: "Legendary",
    frame: "rar rar-legendary",
  },
  margin_tinggi: {
    label: "Margin Tertinggi",
    hint: "Persentase margin paling tebal",
    border: "border-violet-500",
    bg: "bg-violet-500",
    icon: "M19 5L5 19M7.5 7.5h.01M16.5 16.5h.01",
    tier: "Rare",
    frame: "rar rar-rare",
  },
  terbaru: {
    label: "Terbaru",
    hint: "Produk paling baru",
    border: "border-teal-500",
    bg: "bg-teal-500",
    icon: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
    tier: "Uncommon",
    frame: "rar rar-uncommon",
  },
  hampir_habis: {
    label: "Hampir Habis",
    hint: "Laku, stok tinggal sedikit",
    border: "border-indigo-500",
    bg: "bg-indigo-500",
    icon: "M6 2h12M6 22h12M7 2v4a5 5 0 002 4l3 2-3 2a5 5 0 00-2 4v4M17 2v4a5 5 0 01-2 4l-3 2 3 2a5 5 0 012 4v4",
    tier: "Rare",
    frame: "rar rar-rare",
  },
  kurang_jalan: {
    label: "Kurang Jalan",
    hint: "Penjualan paling sedikit",
    border: "border-slate-400 border-dashed",
    bg: "bg-slate-400",
    icon: "M3 7l6 6 4-4 8 8M15 17h6v-6",
    tier: "Common",
    frame: "rar rar-common",
  },
};
export const BADGE_ORDER = [
  "terlaris",
  "cepat_habis",
  "paling_untung",
  "margin_tinggi",
  "hampir_habis",
  "terbaru",
  "kurang_jalan",
];

export const KOREKSI_LOC_LABEL: Record<KoreksiStokChange["location"], string> = {
  gudang: "Gudang",
  cideng: "Cideng",
  tegalgubug: "Tegalgubug",
  ngorder: "Ngorder",
};

type KoreksiLokasi = KoreksiStokChange["location"];
type StokLokasi = Record<KoreksiLokasi, number>;

export interface ReturItem {
  kode?: string | null;
  size?: string | null;
  qty?: number | string | null;
  warna?: unknown;
}

export function sumReturBySize(
  returRows: { items?: unknown }[] | null | undefined,
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const row of returRows ?? []) {
    const items = Array.isArray(row.items) ? (row.items as ReturItem[]) : [];
    for (const it of items) {
      if (!it?.kode || !it.size) continue;
      const qty = Array.isArray(it.warna)
        ? (it.warna as { qty?: unknown }[]).reduce((s, w) => s + (Number(w?.qty) || 0), 0)
        : Number(it.qty) || 0;
      if (qty <= 0) continue;
      const bySize = (out[it.kode] ??= {});
      bySize[it.size] = (bySize[it.size] ?? 0) + qty;
    }
  }
  return out;
}

const KOREKSI_GRUP_LOKASI: KoreksiLokasi[][] = [["gudang"], ["cideng", "tegalgubug", "ngorder"]];

function totalStokBaris(r: Partial<StokLokasi>): number {
  return (r.gudang ?? 0) + (r.cideng ?? 0) + (r.tegalgubug ?? 0) + (r.ngorder ?? 0);
}

export function buildTargetWarna(
  {
    expectedRows,
    soldMap,
    dikirimMap,
  }: {
    expectedRows?: ExpectedStokRow[] | null;
    soldMap?: VariantQtyMap | null;
    dikirimMap?: VariantQtyMap | null;
  } = {},
  kode: string,
  size: string,
): Record<string, number> {
  const target: Record<string, number> = {};
  for (const e of expectedRows ?? []) {
    if (e.kode !== kode || e.size !== size) continue;
    const terjual = Number(soldMap?.[kode]?.[size]?.[e.warna]) || 0;
    const dikirim = Number(dikirimMap?.[kode]?.[size]?.[e.warna]) || 0;
    target[e.warna] = (Number(e.expected_qty) || 0) - terjual - dikirim;
  }
  return target;
}

function targetPerBaris(
  rows: StokWarnaLokasiRow[],
  targetWarna: Record<string, number> | null | undefined,
): { pakaiPola: boolean; target: number[] } {
  const berwarna = rows.filter((r) => r.warna !== "_");
  const lengkap =
    berwarna.length > 0 &&
    berwarna.every((r) => totalStokBaris(r) === 0 || Number.isFinite(targetWarna?.[r.warna]));
  if (!lengkap || !targetWarna) return { pakaiPola: false, target: rows.map(() => 0) };
  const kurangWarna = berwarna.reduce(
    (s, r) => s + Math.max(0, (targetWarna[r.warna] ?? 0) - totalStokBaris(r)),
    0,
  );
  return {
    pakaiPola: true,
    target: rows.map((r) => (r.warna === "_" ? kurangWarna : (targetWarna[r.warna] ?? 0))),
  };
}

export function planKoreksiStok(
  rows: StokWarnaLokasiRow[] | null | undefined,
  deficit: number | null | undefined,
  {
    hanyaGudang = false,
    targetWarna = null,
  }: { hanyaGudang?: boolean; targetWarna?: Record<string, number> | null } = {},
): { changes: KoreksiStokChange[]; sisaKurang: number; pakaiPola: boolean } {
  let sisa = Math.max(0, Math.round(deficit || 0));
  if (sisa === 0) return { changes: [], sisaKurang: 0, pakaiPola: false };

  const list = rows ?? [];
  const sisaStok: StokLokasi[] = list.map((r) => ({
    gudang: r.gudang ?? 0,
    cideng: r.cideng ?? 0,
    tegalgubug: r.tegalgubug ?? 0,
    ngorder: r.ngorder ?? 0,
  }));
  const { pakaiPola, target } = targetPerBaris(list, targetWarna);
  const lama = (r: StokWarnaLokasiRow) => new Date(r.updated_at ?? 0).getTime();
  const grup = hanyaGudang ? KOREKSI_GRUP_LOKASI.slice(0, 1) : KOREKSI_GRUP_LOKASI;
  const tahap = [
    ...(pakaiPola ? grup.map((lokasi) => ({ lokasi, hanyaLebih: true })) : []),
    ...grup.map((lokasi) => ({ lokasi, hanyaLebih: false })),
  ];

  for (const { lokasi, hanyaLebih } of tahap) {
    while (sisa > 0) {
      let pilih = -1;
      for (let i = 0; i < list.length; i++) {
        const stokI = sisaStok[i]!;
        if (!lokasi.some((l) => stokI[l] > 0)) continue;
        const total = totalStokBaris(stokI);
        const skor = total - target[i]!;
        if (hanyaLebih && skor <= 0) continue;
        if (pilih < 0) {
          pilih = i;
          continue;
        }
        const totalPilih = totalStokBaris(sisaStok[pilih]!);
        const skorPilih = totalPilih - target[pilih]!;
        if (
          skor > skorPilih ||
          (skor === skorPilih &&
            (total > totalPilih || (total === totalPilih && lama(list[i]!) < lama(list[pilih]!))))
        ) {
          pilih = i;
        }
      }
      if (pilih < 0) break;
      const stokPilih = sisaStok[pilih]!;
      const loc = lokasi.reduce((a, b) => (stokPilih[b] > stokPilih[a] ? b : a));
      stokPilih[loc] -= 1;
      sisa -= 1;
    }
  }

  const changes: KoreksiStokChange[] = [];
  for (const lokasi of KOREKSI_GRUP_LOKASI) {
    for (const loc of lokasi) {
      list.forEach((r, i) => {
        const from = r[loc] ?? 0;
        const to = sisaStok[i]![loc];
        if (to < from) changes.push({ warna: r.warna, location: loc, from, to });
      });
    }
  }
  return { changes, sisaKurang: sisa, pakaiPola };
}

export function describeBadgeHistory(
  history: Array<{
    badge: string;
    first_seen: string;
    last_seen: string;
    days?: number;
    reason?: string | null;
  }>,
  currentBadge: string | null,
) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  return (history ?? [])
    .filter((h) => BADGE_META[h.badge])
    .map((h) => {
      const current = h.badge === currentBadge;
      const hari = h.days ?? 1;
      const range =
        fmt(h.first_seen) === fmt(h.last_seen)
          ? fmt(h.first_seen)
          : `${fmt(h.first_seen)} – ${fmt(h.last_seen)}`;
      return {
        badge: h.badge,
        label: BADGE_META[h.badge]!.label,
        tier: BADGE_META[h.badge]!.tier,
        current,
        text: current
          ? `Sedang menyandang sejak ${fmt(h.first_seen)} (${hari} hari)`
          : `Pernah masuk nominasi ${range} · bertahan ${hari} hari`,
        reason: h.reason ? `${current ? "Alasan" : "Saat itu"}: ${h.reason}` : null,
      };
    })
    .sort((a, b) => Number(b.current) - Number(a.current));
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const compressImageIfNeededMock = vi.fn();
const overSizeImageNoticeMock = vi.fn(() => "Ukuran gambar melebihi batas 10 MB...");
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  MAX_IMAGE_MB: 10,
  compressImageIfNeeded: (...args: any[]) => (compressImageIfNeededMock as any)(...args),
  overSizeImageNotice: (...args: any[]) => (overSizeImageNoticeMock as any)(...args),
}));

vi.mock("@deera/shared/lib/waFormat", () => ({
  generateWAText: vi.fn(() => "text"),
  generateWABulkText: vi.fn(() => "bulk text"),
}));
vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (url) => url }));

import { DEFAULT_PRODUCT_FILTER } from "./store";
import {
  BADGE_META,
  BADGE_ORDER,
  buildTargetWarna,
  describeBadgeHistory,
  fetchKolaseFile,
  filterAndSortProducts,
  planKoreksiStok,
  processImageFile,
  shareProductsViaWA,
  shareProductViaWA,
  sumReturBySize,
} from "./utils";

function makeFile({ name = "foto.jpg", sizeMB = 3 } = {}) {
  const file = new File(["x"], name, { type: "image/jpeg" });
  Object.defineProperty(file, "size", { value: Math.round(sizeMB * 1024 * 1024) });
  return file;
}

const ORIGINAL_CREATE_OBJECT_URL = globalThis.URL.createObjectURL;

beforeEach(() => {
  compressImageIfNeededMock.mockReset();
  overSizeImageNoticeMock.mockClear();
  globalThis.URL.createObjectURL = vi.fn(() => "blob://preview");
});

describe("processImageFile", () => {
  it("file di bawah limit: langsung return done, tanpa panggil compressImageIfNeeded/onNotice", async () => {
    const file = makeFile({ sizeMB: 3 });
    const onNotice = vi.fn();
    const onError = vi.fn();

    const result = await processImageFile(file, { onNotice, onError });

    expect(compressImageIfNeededMock).not.toHaveBeenCalled();
    expect(onNotice).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      type: "file",
      file,
      preview: "blob://preview",
      status: "done",
      originalSizeMB: 3,
      compressedSizeMB: 3,
      compressed: false,
    });
  });

  it("file di atas limit & kompresi berhasil: memanggil onNotice lalu return hasil kompresi", async () => {
    const file = makeFile({ sizeMB: 15 });
    const compressedFile = makeFile({ sizeMB: 6, name: "foto-compressed.jpg" });
    compressImageIfNeededMock.mockResolvedValue({
      file: compressedFile,
      originalSizeMB: 15,
      compressedSizeMB: 6,
      compressed: true,
      stillTooBig: false,
    });
    const onNotice = vi.fn();

    const result = await processImageFile(file, { onNotice });

    expect(onNotice).toHaveBeenCalledWith(overSizeImageNoticeMock());
    expect(result).toMatchObject({
      type: "file",
      file: compressedFile,
      status: "done",
      originalSizeMB: 15,
      compressedSizeMB: 6,
      compressed: true,
    });
  });

  it("file di atas limit & masih terlalu besar setelah kompresi: return null, memanggil onError dengan pesan yang sesuai", async () => {
    const file = makeFile({ sizeMB: 40 });
    compressImageIfNeededMock.mockResolvedValue({
      file,
      originalSizeMB: 40,
      compressedSizeMB: 12,
      compressed: true,
      stillTooBig: true,
    });
    const onError = vi.fn();

    const result = await processImageFile(file, { onError });

    expect(result).toBeNull();
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("masih melebihi batas maksimum"));
  });

  it("compressImageIfNeeded throw: return null, memanggil onError dengan pesan generik", async () => {
    const file = makeFile({ sizeMB: 20 });
    compressImageIfNeededMock.mockRejectedValue(new Error("worker crash"));
    const onError = vi.fn();

    const result = await processImageFile(file, { onError });

    expect(result).toBeNull();
    expect(onError).toHaveBeenCalledWith("Gagal memproses gambar. Coba gambar lain.");
  });
});

describe("shareProductViaWA", () => {
  const product = {
    kode: "D-07-OSK",
    image: "gamis-dewi.jpg",
    video: null,
    seri_warna: null,
  };

  let originalShare;
  let originalCanShare;
  let originalFetch;
  let originalOpen;

  beforeEach(() => {
    originalShare = navigator.share;
    originalCanShare = navigator.canShare;
    originalFetch = globalThis.fetch;
    originalOpen = window.open;
    window.open = vi.fn();
  });

  afterEach(() => {
    navigator.share = originalShare;
    navigator.canShare = originalCanShare;
    globalThis.fetch = originalFetch;
    window.open = originalOpen;
    vi.restoreAllMocks();
  });

  it("prioritas 1: memakai foto seri_warna kalau ada (mengalahkan image & video)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA({
      ...product,
      seri_warna: "seri-warna.jpg",
      image: "main.jpg",
      video: "https://example.com/v.mp4",
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "seri-warna.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ method: "share-file" });
  });

  it("prioritas 2: fallback ke foto utama kalau seri_warna tidak ada", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductViaWA({
      ...product,
      seri_warna: null,
      image: "main.jpg",
      video: "https://example.com/v.mp4",
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "main.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("prioritas 3: fallback ke video kalau seri_warna & image tidak ada", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "video/mp4" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductViaWA({
      ...product,
      seri_warna: null,
      image: null,
      video: "https://example.com/v.mp4",
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://example.com/v.mp4",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("guard busy: panggilan kedua yang overlap langsung resolve { method: 'busy' } tanpa fetch/share lagi", async () => {
    let resolveShare;
    navigator.share = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShare = resolve;
        }),
    );
    navigator.canShare = vi.fn().mockReturnValue(true);
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });

    const firstCall = shareProductViaWA({ ...product, image: "main.jpg" });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    const fetchCallsBeforeSecond = vi.mocked(globalThis.fetch).mock.calls.length;
    const shareCallsBeforeSecond = vi.mocked(navigator.share).mock.calls.length;

    const secondResult = await shareProductViaWA({ ...product, image: "main.jpg" });
    expect(secondResult).toEqual({ method: "busy" });
    expect(vi.mocked(globalThis.fetch).mock.calls.length).toBe(fetchCallsBeforeSecond);
    expect(vi.mocked(navigator.share).mock.calls.length).toBe(shareCallsBeforeSecond);

    resolveShare(undefined);
    await firstCall;
  });

  it("InvalidStateError diperlakukan sama seperti AbortError: resolve 'aborted', TIDAK jatuh ke wa-link", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    const invalidStateError = Object.assign(new Error("busy"), { name: "InvalidStateError" });
    navigator.share = vi.fn().mockRejectedValue(invalidStateError);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA({ ...product, image: "main.jpg" });

    expect(result).toEqual({ method: "aborted" });
    expect(window.open).not.toHaveBeenCalled();
  });

  it("fallback ke share teks saja saat canShare menolak file", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(false);

    const result = await shareProductViaWA(product);

    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.any(String) }),
    );
    expect(navigator.share).not.toHaveBeenCalledWith(
      expect.objectContaining({ files: expect.anything() }),
    );
    expect(result).toEqual({ method: "share-text" });
  });

  it("navigator.share tidak tersedia: SKIP fetch sama sekali, langsung wa-link (fix: hindari popup diblok karena delay fetch menghabiskan transient activation)", async () => {
    globalThis.fetch = vi.fn();
    (navigator.share as any) = undefined;
    (navigator.canShare as any) = undefined;

    const result = await shareProductViaWA(product);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/?text="),
      "_blank",
    );
    expect(result).toEqual({ method: "wa-link" });
  });

  it("kandidat prioritas tertinggi gagal fetch: TIDAK cascade ke kandidat berikutnya (batasi total delay pre-share, cegah transient activation habis — fix bug 'klik share gaada efek')", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("timeout"));
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA({
      ...product,
      seri_warna: "seri-warna.jpg",
      image: "main.jpg",
      video: "https://example.com/v.mp4",
    });

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "seri-warna.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(result).toEqual({ method: "share-text" });
    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.any(String) }),
    );
  });

  it("fetch foto gagal/timeout tapi navigator.share tersedia: tetap lanjut ke share teks (tidak throw, tidak macet)", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("network down"));
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA({ ...product, image: "main.jpg" });

    expect(result).toEqual({ method: "share-text" });
    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.any(String) }),
    );
  });

  it("fetch foto yang menggantung (network sangat lambat) dibatalkan lewat timeout, tidak menunggu tanpa batas", async () => {
    vi.useFakeTimers();
    try {
      globalThis.fetch = vi.fn().mockImplementation((url, { signal } = {}) => {
        return new Promise((_resolve, reject) => {
          signal?.addEventListener("abort", () => {
            const abortErr = new Error("aborted");
            abortErr.name = "AbortError";
            reject(abortErr);
          });
        });
      });
      navigator.share = vi.fn().mockResolvedValue(undefined);
      navigator.canShare = vi.fn().mockReturnValue(true);

      const pending = shareProductViaWA({ ...product, image: "main.jpg" });
      await vi.advanceTimersByTimeAsync(3000);
      const result = await pending;

      expect(result).toEqual({ method: "share-text" });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("shareProductsViaWA", () => {
  const productA = { kode: "D-01-OSK", image: "a.jpg", seri_warna: null };
  const productB = { kode: "D-02-SFN", image: "b.jpg", seri_warna: null };

  let originalShare;
  let originalCanShare;
  let originalFetch;
  let originalOpen;

  beforeEach(() => {
    originalShare = navigator.share;
    originalCanShare = navigator.canShare;
    originalFetch = globalThis.fetch;
    originalOpen = window.open;
    window.open = vi.fn();
  });

  afterEach(() => {
    navigator.share = originalShare;
    navigator.canShare = originalCanShare;
    globalThis.fetch = originalFetch;
    window.open = originalOpen;
    vi.restoreAllMocks();
  });

  it("fetch semua foto kandidat PARALEL (bukan berurutan) & share dengan files gabungan", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA, productB]);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "a.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "b.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(result).toEqual({ method: "share-file", fileCount: 2 });
    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({
        files: expect.arrayContaining([expect.any(File), expect.any(File)]),
        text: "bulk text",
      }),
    );
  });

  it("prioritas seri_warna > foto utama per-produk (sama seperti share single-produk)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductsViaWA([{ ...productA, seri_warna: "seri-a.jpg" }]);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "seri-a.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it("kolase didahulukan: file kolase yg dikirim, bukan foto utama", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA], {
      kolaseByKode: { "D-01-OSK": { image: "kolase-a.png", thumb: "kolase-a.jpg" } },
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "kolase-a.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).not.toHaveBeenCalledWith("kolase-a.png", expect.anything());
    expect(result).toEqual({ method: "share-file", fileCount: 1 });
    const files = (vi.mocked(navigator.share).mock.calls[0]![0] as any).files;
    expect(files).toHaveLength(1);
    expect(files![0].name).toBe("D-01-OSK-kolase.jpg");
  });

  it("kolase gagal diambil: fallback ke foto utama", async () => {
    globalThis.fetch = vi.fn().mockImplementation((url) => {
      if (url === "kolase-a.jpg") return Promise.reject(new Error("timeout"));
      return Promise.resolve({
        ok: true,
        blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
      });
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductsViaWA([productA], {
      kolaseByKode: { "D-01-OSK": { image: "kolase-a.png", thumb: "kolase-a.jpg" } },
    });

    const files = (vi.mocked(navigator.share).mock.calls[0]![0] as any).files;
    expect(files).toHaveLength(1);
    expect(files![0].name).toBe("D-01-OSK.jpg");
  });

  it("produk tanpa kolase tetap pakai foto utama", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA, productB], {
      kolaseByKode: { "D-01-OSK": { image: "kolase-a.png", thumb: "kolase-a.jpg" } },
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "b.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    const names = (vi.mocked(navigator.share).mock.calls[0]![0] as any).files
      .map((f) => f.name)
      .sort();
    expect(names).toEqual(["D-01-OSK-kolase.jpg", "D-02-SFN.jpg"]);
    expect(result).toEqual({ method: "share-file", fileCount: 2 });
  });

  it("satu produk gagal fetch fotonya: produk lain tetap ikut, share tetap jalan dgn file yg berhasil saja", async () => {
    globalThis.fetch = vi.fn().mockImplementation((url) => {
      if (url === "a.jpg") return Promise.reject(new Error("timeout"));
      return Promise.resolve({
        ok: true,
        blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
      });
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA, productB]);

    expect(result).toEqual({ method: "share-file", fileCount: 1 });
  });

  it("produk tanpa image & seri_warna dilewati dari kandidat foto (tidak error)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const noImageProduct = { kode: "D-03-XXX", image: null, seri_warna: null };
    const result = await shareProductsViaWA([noImageProduct]);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(result).toEqual({ method: "share-text" });
  });

  it("semua fetch foto gagal: fallback ke share teks saja (tidak macet, tidak throw)", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("network down"));
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA, productB]);

    expect(result).toEqual({ method: "share-text" });
    expect(navigator.share).toHaveBeenCalledWith(expect.objectContaining({ text: "bulk text" }));
  });

  it("navigator.share tidak tersedia: langsung wa-link, TIDAK fetch foto sama sekali", async () => {
    globalThis.fetch = vi.fn();
    (navigator.share as any) = undefined;
    (navigator.canShare as any) = undefined;

    const result = await shareProductsViaWA([productA, productB]);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/?text="),
      "_blank",
    );
    expect(result).toEqual({ method: "wa-link" });
  });

  it("InvalidStateError diperlakukan sama seperti AbortError: resolve 'aborted', TIDAK jatuh ke wa-link", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    const invalidStateError = Object.assign(new Error("busy"), { name: "InvalidStateError" });
    navigator.share = vi.fn().mockRejectedValue(invalidStateError);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([productA]);

    expect(result).toEqual({ method: "aborted" });
    expect(window.open).not.toHaveBeenCalled();
  });

  it("guard shareInFlight DIPAKAI BERSAMA shareProductViaWA (single) — overlap keduanya sama-sama ditolak 'busy'", async () => {
    let resolveShare;
    navigator.share = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShare = resolve;
        }),
    );
    navigator.canShare = vi.fn().mockReturnValue(true);
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });

    const firstCall = shareProductsViaWA([productA, productB]);
    for (let i = 0; i < 50 && vi.mocked(navigator.share).mock.calls.length === 0; i++) {
      await Promise.resolve();
    }
    expect(navigator.share).toHaveBeenCalled();

    const secondResult = await shareProductViaWA({
      kode: "D-99-XXX",
      image: "c.jpg",
    });
    expect(secondResult).toEqual({ method: "busy" });

    resolveShare(undefined);
    await firstCall;
  });

  it("array kosong: tidak fetch apa pun, tetap share teks (bulk text kosong tapi valid)", async () => {
    globalThis.fetch = vi.fn();
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductsViaWA([]);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(result).toEqual({ method: "share-text" });
  });
});

describe("filterAndSortProducts", () => {
  const P1 = { kode: "A-01", created_at: "2026-03-01", variants: [], warna: [] };
  const P2 = { kode: "A-02", created_at: "2026-03-01", variants: [], warna: [] };
  const P3 = { kode: "A-03", created_at: "2026-01-01", variants: [], warna: [] };
  const DEFAULT_FILTER = {
    size: "",
    warna: "",
    stokStatus: "semua",
    lokasi: "semua",
    hargaMin: "",
    hargaMax: "",
    hppMin: "",
    hppMax: "",
    sort: "terbaru",
  };

  it('default "terbaru": produk terbaru dibuat duluan, lalu kode sebagai tiebreak (permintaan Denny 2026-08)', () => {
    const result = filterAndSortProducts([P3, P2, P1], DEFAULT_FILTER);
    expect(result.map((p) => p.kode)).toEqual(["A-01", "A-02", "A-03"]);
  });

  it('sort "terlaris" tidak terpengaruh (tiebreak kode hanya berlaku utk "terbaru")', () => {
    const result = filterAndSortProducts(
      [P1, P2, P3],
      { ...DEFAULT_FILTER, sort: "terlaris" },
      {
        soldQtyMap: { "A-01": 5, "A-02": 10, "A-03": 1 },
      },
    );
    expect(result.map((p) => p.kode)).toEqual(["A-02", "A-01", "A-03"]);
  });

  it('sort "kode-az"/"kode-za" murni urutan kode (tidak terpengaruh created_at)', () => {
    const acak = [P2, P3, P1];
    const az = filterAndSortProducts(acak, { ...DEFAULT_FILTER, sort: "kode-az" });
    expect(az.map((p) => p.kode)).toEqual(["A-01", "A-02", "A-03"]);
    const za = filterAndSortProducts(acak, { ...DEFAULT_FILTER, sort: "kode-za" });
    expect(za.map((p) => p.kode)).toEqual(["A-03", "A-02", "A-01"]);
  });

  it("urutan kode memakai angka, bukan huruf (D-9 sebelum D-10)", () => {
    const base = { created_at: "2026-03-01", variants: [], warna: [] };
    const list = ["D-100-SFN", "D-10-OSK", "D-9-OSK"].map((kode) => ({ ...base, kode }));
    for (const sort of ["kode-az", "terbaru"]) {
      const result = filterAndSortProducts(list, { ...DEFAULT_FILTER, sort });
      expect(result.map((p) => p.kode)).toEqual(["D-9-OSK", "D-10-OSK", "D-100-SFN"]);
    }
  });

  it("search & filter tetap jalan normal sebelum sort diterapkan", () => {
    const list = [P1, { ...P2, bahan: "Ceruti Babydoll" }, P3];
    const result = filterAndSortProducts(list, DEFAULT_FILTER, { search: "ceruti" });
    expect(result.map((p) => p.kode)).toEqual(["A-02"]);
  });

  it("search tidak mencocokkan nama produk dari data lama", () => {
    const list = [P1, { ...P2, nama: "Amanda" }, P3];
    expect(filterAndSortProducts(list, DEFAULT_FILTER, { search: "Amanda" })).toEqual([]);
  });

  // Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
  // bakal ada lagi ... dihilangkan dari list produk active, tapi nanti
  // bisa tetap dilihat, bisa dengan filter".
  describe("statusProduk (sold out permanen / discontinued)", () => {
    const AKTIF = {
      kode: "A-01",
      created_at: "2026-03-01",
      variants: [],
      warna: [],
      discontinued: false,
    };
    const NONAKTIF = {
      kode: "A-02",
      created_at: "2026-01-01",
      variants: [],
      warna: [],
      discontinued: true,
    };

    it("default (statusProduk tidak diset) -> sembunyikan produk discontinued, sama seperti 'aktif'", () => {
      const result = filterAndSortProducts([AKTIF, NONAKTIF], DEFAULT_FILTER);
      expect(result.map((p) => p.kode)).toEqual(["A-01"]);
    });

    it('statusProduk "aktif" -> sembunyikan discontinued', () => {
      const result = filterAndSortProducts([AKTIF, NONAKTIF], {
        ...DEFAULT_FILTER,
        statusProduk: "aktif",
      });
      expect(result.map((p) => p.kode)).toEqual(["A-01"]);
    });

    it('statusProduk "nonaktif" -> cuma tampilkan yang discontinued', () => {
      const result = filterAndSortProducts([AKTIF, NONAKTIF], {
        ...DEFAULT_FILTER,
        statusProduk: "nonaktif",
      });
      expect(result.map((p) => p.kode)).toEqual(["A-02"]);
    });

    it('statusProduk "semua" -> tampilkan keduanya', () => {
      const result = filterAndSortProducts([AKTIF, NONAKTIF], {
        ...DEFAULT_FILTER,
        statusProduk: "semua",
      });
      expect(result.map((p) => p.kode).sort()).toEqual(["A-01", "A-02"]);
    });
  });

  // Admin: "tambahin juga ke filter, mana aja yang belum pernah dibawa
  // ke cideng, mana aja yang belum pernah dibawa ke tegalgubug".
  describe("belumKePasar", () => {
    const belumKePasarMap = {
      "A-01": ["cideng", "tegalgubug"],
      "A-02": ["tegalgubug"],
      // A-03 tidak ada di map = sudah pernah ke semua pasar
    };

    it('default "semua" -> tidak memfilter apa pun', () => {
      const result = filterAndSortProducts([P1, P2, P3], DEFAULT_FILTER, { belumKePasarMap });
      expect(result.map((p) => p.kode).sort()).toEqual(["A-01", "A-02", "A-03"]);
    });

    it('"cideng" -> hanya kode yg belum pernah ke cideng', () => {
      const result = filterAndSortProducts(
        [P1, P2, P3],
        { ...DEFAULT_FILTER, belumKePasar: "cideng" },
        { belumKePasarMap },
      );
      expect(result.map((p) => p.kode)).toEqual(["A-01"]);
    });

    it('"tegalgubug" -> hanya kode yg belum pernah ke tegalgubug', () => {
      const result = filterAndSortProducts(
        [P1, P2, P3],
        { ...DEFAULT_FILTER, belumKePasar: "tegalgubug" },
        { belumKePasarMap },
      );
      expect(result.map((p) => p.kode).sort()).toEqual(["A-01", "A-02"]);
    });

    it("tanpa belumKePasarMap (default {}) -> tidak ada yg lolos filter selain 'semua'", () => {
      const result = filterAndSortProducts([P1, P2, P3], {
        ...DEFAULT_FILTER,
        belumKePasar: "cideng",
      });
      expect(result).toEqual([]);
    });
  });
});

describe("BADGE_META", () => {
  it("setiap kategori punya label, border, dan warna ikon (tanpa merah)", () => {
    BADGE_ORDER.forEach((k) => {
      expect(BADGE_META[k].label).toBeTruthy();
      expect(BADGE_META[k].border).toMatch(/^border-/);
      expect(BADGE_META[k].bg).toMatch(/^bg-/);
      expect(BADGE_META[k].frame).toMatch(/^rar rar-/);
      expect(BADGE_META[k].tier).toBeTruthy();
      expect(BADGE_META[k].border).not.toMatch(/red|rose/);
    });
  });
});

describe("describeBadgeHistory", () => {
  it("menandai lencana aktif dan yang pernah saja, aktif dulu", () => {
    const rows = describeBadgeHistory(
      [
        {
          badge: "terbaru",
          first_seen: "2026-10-01T00:00:00Z",
          last_seen: "2026-10-05T00:00:00Z",
          days: 5,
          reason: "Produk terbaru",
        },
        {
          badge: "terlaris",
          first_seen: "2026-10-10T00:00:00Z",
          last_seen: "2026-10-16T00:00:00Z",
          days: 7,
          reason: "Terjual 55 pcs",
        },
        { badge: "xx", first_seen: "2026-10-10T00:00:00Z", last_seen: "2026-10-16T00:00:00Z" },
      ],
      "terlaris",
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ badge: "terlaris", current: true, tier: "Mythic" });
    expect(rows[0].text).toMatch(/Sedang menyandang/);
    expect(rows[0].text).toMatch(/7 hari/);
    expect(rows[0].reason).toBe("Alasan: Terjual 55 pcs");
    expect(rows[1].text).toMatch(/Pernah masuk nominasi/);
    expect(rows[1].text).toMatch(/bertahan 5 hari/);
    expect(rows[1].reason).toBe("Saat itu: Produk terbaru");
  });
});

// Admin: "ambil data ... kurangi langsung stoknya menjadi angka yang
// benar/seharusnya, tapi kurangi stok gudang dulu, kalau masih kurang
// baru ambil dari stok yang sudah lama tidak di stok opname/transfer".
describe("planKoreksiStok", () => {
  const baris = (warna, gudang, extra = {}) => ({
    warna,
    gudang,
    cideng: 0,
    tegalgubug: 0,
    ngorder: 0,
    updated_at: "2026-11-01",
    ...extra,
  });

  it("deficit 0 atau negatif -> tidak ada perubahan", () => {
    const rows = [baris("HITAM", 10)];
    expect(planKoreksiStok(rows, 0)).toEqual({ changes: [], sisaKurang: 0, pakaiPola: false });
    expect(planKoreksiStok(rows, -5)).toEqual({ changes: [], sisaKurang: 0, pakaiPola: false });
  });

  it("tanpa Buku Potongan: 3 warna x 10, potong 20 -> rata, bukan menghabiskan 2 warna", () => {
    const rows = [
      baris("HITAM", 10, { updated_at: "2026-10-01" }),
      baris("PUTIH", 10, { updated_at: "2026-11-01" }),
      baris("MERAH", 10, { updated_at: "2026-12-01" }),
    ];
    const { changes, sisaKurang, pakaiPola } = planKoreksiStok(rows, 20);
    expect(sisaKurang).toBe(0);
    expect(pakaiPola).toBe(false);
    expect(changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 10, to: 3 },
      { warna: "PUTIH", location: "gudang", from: 10, to: 3 },
      { warna: "MERAH", location: "gudang", from: 10, to: 4 },
    ]);
  });

  it("tanpa Buku Potongan: warna yang stoknya paling banyak dipotong duluan sampai rata", () => {
    const rows = [baris("HITAM", 20), baris("PUTIH", 2), baris("MERAH", 2)];
    const { changes } = planKoreksiStok(rows, 6);
    expect(changes).toEqual([{ warna: "HITAM", location: "gudang", from: 20, to: 14 }]);
  });

  it("dengan Buku Potongan: tiap warna dipotong sesuai kelebihannya terhadap pola", () => {
    const rows = [baris("HITAM", 12), baris("PUTIH", 10), baris("MERAH", 4)];
    const targetWarna = { HITAM: 4, PUTIH: 8, MERAH: 4 };
    const { changes, sisaKurang, pakaiPola } = planKoreksiStok(rows, 10, { targetWarna });
    expect(pakaiPola).toBe(true);
    expect(sisaKurang).toBe(0);
    expect(changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 12, to: 4 },
      { warna: "PUTIH", location: "gudang", from: 10, to: 8 },
    ]);
  });

  it("pola tidak lengkap (ada warna berstok tanpa baris buku potong) -> kembali rata biasa", () => {
    const rows = [baris("HITAM", 10), baris("PUTIH", 10)];
    const { changes, pakaiPola } = planKoreksiStok(rows, 4, { targetWarna: { HITAM: 0 } });
    expect(pakaiPola).toBe(false);
    expect(changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 10, to: 8 },
      { warna: "PUTIH", location: "gudang", from: 10, to: 8 },
    ]);
  });

  it("stok tanpa warna (_) hanya dipertahankan sebanyak kekurangan warna lain menurut pola", () => {
    const rows = [baris("HITAM", 2), baris("_", 6)];
    const { changes } = planKoreksiStok(rows, 4, { targetWarna: { HITAM: 4 } });
    expect(changes).toEqual([{ warna: "_", location: "gudang", from: 6, to: 2 }]);
  });

  it("Gudang tidak cukup -> sisanya dari lokasi lain, lokasi dgn stok warna terbanyak duluan", () => {
    const rows = [
      baris("HITAM", 2, { cideng: 1, tegalgubug: 5 }),
      baris("PUTIH", 2, { cideng: 3 }),
    ];
    const { changes, sisaKurang } = planKoreksiStok(rows, 8);
    expect(sisaKurang).toBe(0);
    expect(changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 2, to: 0 },
      { warna: "PUTIH", location: "gudang", from: 2, to: 0 },
      { warna: "HITAM", location: "tegalgubug", from: 5, to: 1 },
    ]);
  });

  it("stok yang ada tidak cukup sama sekali -> dikurangi maksimal ke 0, sisaKurang > 0", () => {
    const rows = [baris("HITAM", 2, { cideng: 1 })];
    const { changes, sisaKurang } = planKoreksiStok(rows, 10);
    expect(sisaKurang).toBe(7);
    expect(changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 2, to: 0 },
      { warna: "HITAM", location: "cideng", from: 1, to: 0 },
    ]);
  });

  it("stok sama persis -> warna yang paling lama di-update dipotong duluan", () => {
    const rows = [baris("HITAM", 10), baris("PUTIH", 10, { updated_at: null })];
    const { changes } = planKoreksiStok(rows, 1);
    expect(changes).toEqual([{ warna: "PUTIH", location: "gudang", from: 10, to: 9 }]);
  });

  it("rows kosong/undefined -> tidak crash, sisaKurang = deficit", () => {
    expect(planKoreksiStok([], 5)).toEqual({ changes: [], sisaKurang: 5, pakaiPola: false });
    expect(planKoreksiStok(undefined, 5)).toEqual({ changes: [], sisaKurang: 5, pakaiPola: false });
  });

  it("hanyaGudang: hanya potong stok gudang, lokasi lain tidak disentuh, sisanya jadi sisaKurang", () => {
    const rows = [baris("HITAM", 2, { cideng: 5 }), baris("PUTIH", 1, { tegalgubug: 4 })];
    expect(planKoreksiStok(rows, 6, { hanyaGudang: true })).toEqual({
      changes: [
        { warna: "HITAM", location: "gudang", from: 2, to: 0 },
        { warna: "PUTIH", location: "gudang", from: 1, to: 0 },
      ],
      sisaKurang: 3,
      pakaiPola: false,
    });
  });
});

describe("sumReturBySize", () => {
  it("jumlah qty retur per kode + ukuran, baik item dgn daftar warna maupun qty biasa", () => {
    const rows = [
      {
        items: [
          {
            kode: "D-01",
            size: "Midi",
            qty: null,
            warna: [
              { nama: "HITAM", qty: 2 },
              { nama: "PUTIH", qty: 1 },
            ],
          },
        ],
      },
      {
        items: [
          { kode: "D-01", size: "Midi", qty: 1 },
          { kode: "D-02", size: "Gamis", qty: 2 },
        ],
      },
      {
        items: [
          { kode: "D-03", size: null, qty: 5 },
          { kode: "D-04", size: "Midi", qty: 0 },
        ],
      },
    ];
    expect(sumReturBySize(rows)).toEqual({ "D-01": { Midi: 4 }, "D-02": { Gamis: 2 } });
  });

  it("kosong/undefined -> {}", () => {
    expect(sumReturBySize(undefined)).toEqual({});
  });
});

describe("buildTargetWarna", () => {
  it("potongan dikurangi terjual dan dikirim per warna, hanya kode+ukuran yang diminta", () => {
    const pola = {
      expectedRows: [
        { kode: "D-01", size: "Midi", warna: "HITAM", expected_qty: 20 },
        { kode: "D-01", size: "Midi", warna: "PUTIH", expected_qty: 15 },
        { kode: "D-01", size: "Gamis", warna: "HITAM", expected_qty: 9 },
        { kode: "D-02", size: "Midi", warna: "HITAM", expected_qty: 9 },
      ],
      soldMap: { "D-01": { Midi: { HITAM: 12, PUTIH: 3 } } },
      dikirimMap: { "D-01": { Midi: { PUTIH: 2 } } },
    };
    expect(buildTargetWarna(pola, "D-01", "Midi")).toEqual({ HITAM: 8, PUTIH: 10 });
  });

  it("rejected pieces of a color are not expected either", () => {
    const pola = {
      expectedRows: [{ kode: "D-01", size: "Midi", warna: "HITAM", expected_qty: 20 }],
      soldMap: {},
      dikirimMap: {},
      rejectMap: { "D-01": { Midi: { HITAM: 2 } }, "D-02": { Midi: { HITAM: 9 } } },
    };
    expect(buildTargetWarna(pola, "D-01", "Midi")).toEqual({ HITAM: 18 });
  });

  it("tanpa data -> objek kosong", () => {
    expect(buildTargetWarna(undefined, "D-01", "Midi")).toEqual({});
  });
});

describe("fetchKolaseFile", () => {
  let originalFetch;
  beforeEach(() => {
    originalFetch = globalThis.fetch;
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("unduh versi penuh dulu, nama file kode-kolase.png", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/png" })),
    });
    const file = await fetchKolaseFile("D-01", { image: "k.png", thumb: "k.jpg" });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledWith("k.png", expect.anything());
    expect(file!.fileName).toBe("D-01-kolase.png");
  });

  it("versi penuh gagal: pakai thumb", async () => {
    globalThis.fetch = vi.fn().mockImplementation((url) =>
      url === "k.png"
        ? Promise.resolve({ ok: false })
        : Promise.resolve({
            ok: true,
            blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
          }),
    );
    const file = await fetchKolaseFile("D-01", { image: "k.png", thumb: "k.jpg" });
    expect(file!.fileName).toBe("D-01-kolase.jpg");
  });

  it("semua gagal atau tidak ada kolase: null", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("down"));
    expect(await fetchKolaseFile("D-01", { image: "k.png", thumb: "k.jpg" })).toBeNull();
    expect(await fetchKolaseFile("D-01", undefined)).toBeNull();
  });
});

describe("filterAndSortProducts: urutan stok dan filter foto", () => {
  const P = [
    {
      kode: "D-01",
      image: "a.jpg",
      created_at: "2026-12-01",
      variants: [{ size: "Midi" }],
    },
    {
      kode: "D-02",
      image: null,
      created_at: "2026-12-03",
      variants: [{ size: "Gamis" }],
    },
    {
      kode: "D-03",
      image: "c.jpg",
      created_at: "2026-12-02",
      variants: [{ size: "Midi" }],
      discontinued: true,
    },
  ];
  const stokMap = {
    "D-01": { gudang: 2, cideng: 0, tegalgubug: 0 },
    "D-02": { gudang: 5, cideng: 3, tegalgubug: 0 },
  };
  const kolaseByKode = { "D-02": { image: "k.png", thumb: "k.jpg" } };
  const kodes = (list) => list.map((p) => p.kode);

  it("default: produk sold out permanen disembunyikan, urut terbaru", () => {
    expect(kodes(filterAndSortProducts(P as never, DEFAULT_PRODUCT_FILTER, { stokMap }))).toEqual([
      "D-02",
      "D-01",
    ]);
  });

  it("urut kode A-Z/Z-A dan stok terbanyak/paling sedikit", () => {
    const all = { ...DEFAULT_PRODUCT_FILTER, statusProduk: "semua" };
    expect(
      kodes(filterAndSortProducts(P as never, { ...all, sort: "kode-az" }, { stokMap })),
    ).toEqual(["D-01", "D-02", "D-03"]);
    expect(
      kodes(filterAndSortProducts(P as never, { ...all, sort: "kode-za" }, { stokMap })),
    ).toEqual(["D-03", "D-02", "D-01"]);
    expect(
      kodes(filterAndSortProducts(P as never, { ...all, sort: "stok-terbanyak" }, { stokMap })),
    ).toEqual(["D-02", "D-01", "D-03"]);
    expect(
      kodes(filterAndSortProducts(P as never, { ...all, sort: "stok-sedikit" }, { stokMap })),
    ).toEqual(["D-03", "D-01", "D-02"]);
  });

  it("filter foto, stok, lokasi, ukuran", () => {
    const f = (patch = {}) =>
      kodes(
        filterAndSortProducts(
          P as never,
          { ...DEFAULT_PRODUCT_FILTER, statusProduk: "semua", ...patch },
          { stokMap, kolaseByKode },
        ),
      );
    expect(f({ foto: "kolase" })).toEqual(["D-02"]);
    expect(f({ foto: "tanpa-kolase" })).toEqual(["D-03", "D-01"]);
    expect(f({ foto: "tanpa-foto" })).toEqual([]);
    expect(f({ stokStatus: "habis" })).toEqual(["D-03"]);
    expect(f({ lokasi: "cideng" })).toEqual(["D-02"]);
    expect(f({ size: "Midi" })).toEqual(["D-03", "D-01"]);
  });
});

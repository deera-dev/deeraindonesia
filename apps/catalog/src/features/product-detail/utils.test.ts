import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({
  cldUrl: (url) => (url ? `cld:${url}` : url),
}));

const { buildShareText, shareProductViaWA, getAdjacentKodes, getNearbyProducts } = await import(
  "./utils"
);

describe("buildShareText", () => {
  it("tidak menyertakan harga sama sekali", () => {
    const text = buildShareText({
      kode: "D-07-OSK",
      bahan: "Ceruti Babydoll",
      variants: [{ size: "Midi", harga: 250000 }],
    } as never);
    expect(text).not.toMatch(/harga/i);
    expect(text).not.toContain("250000");
    expect(text).not.toContain("Rp");
  });

  it("menyertakan kode, bahan, & link katalog, tanpa nama produk", () => {
    const text = buildShareText({
      kode: "D-07-OSK",
      nama: "Gamis Dewi",
      bahan: "Ceruti",
    } as never);
    expect(text).toContain("*D-07-OSK*");
    expect(text).not.toContain("Gamis Dewi");
    expect(text).toContain("Bahan: Ceruti");
    expect(text).toContain("https://catalog.deera.id/code/D-07-OSK");
  });

  it("tidak menampilkan baris Bahan saat product.bahan kosong", () => {
    const text = buildShareText({ kode: "D-07-OSK" } as never);
    expect(text).not.toContain("Bahan:");
  });
});

describe("shareProductViaWA", () => {
  const product = {
    kode: "D-07-OSK",
    image: "gamis-dewi.jpg",
    video: null,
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

  it("share dengan foto saat navigator.share & canShare mendukung file", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA(product as never);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "cld:gamis-dewi.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({ files: expect.any(Array), text: expect.any(String) }),
    );
    expect(result).toEqual({ method: "share-file" });
  });

  it("coba foto utama dulu sebelum video (video jadi prioritas terakhir)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductViaWA({
      ...product,
      image: "gamis-dewi.jpg",
      video: "https://example.com/v.mp4",
    } as never);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "cld:gamis-dewi.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("prioritas 1: memakai foto seri_warna kalau ada (mengalahkan image & video)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
    });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductViaWA({
      ...product,
      seri_warna: "seri-warna.jpg",
      image: "gamis-dewi.jpg",
      video: "https://example.com/v.mp4",
    } as never);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "cld:seri-warna.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("fallback ke foto utama saat fetch foto seri_warna gagal/404", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(new Blob(["x"], { type: "image/jpeg" })),
      });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    await shareProductViaWA({
      ...product,
      seri_warna: "seri-warna.jpg",
      image: "gamis-dewi.jpg",
    } as never);

    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      1,
      "cld:seri-warna.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      "cld:gamis-dewi.jpg",
      expect.objectContaining({ signal: expect.anything() }),
    );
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

    const firstCall = shareProductViaWA(product as never);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    const fetchCallsBeforeSecond = vi.mocked(globalThis.fetch).mock.calls.length;
    const shareCallsBeforeSecond = vi.mocked(navigator.share).mock.calls.length;

    const secondResult = await shareProductViaWA(product as never);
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

    const result = await shareProductViaWA(product as never);

    expect(result).toEqual({ method: "aborted" });
    expect(window.open).not.toHaveBeenCalled();
  });

  it("fallback ke share teks saja saat canShare menolak file", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(false);

    const result = await shareProductViaWA(product as never);

    expect(navigator.share).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.any(String) }),
    );
    expect(navigator.share).not.toHaveBeenCalledWith(
      expect.objectContaining({ files: expect.anything() }),
    );
    expect(result).toEqual({ method: "share-text" });
  });

  it("mengembalikan method 'aborted' saat user membatalkan share", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
    const abortError = Object.assign(new Error("aborted"), { name: "AbortError" });
    navigator.share = vi.fn().mockRejectedValue(abortError);
    navigator.canShare = vi.fn().mockReturnValue(false);

    const result = await shareProductViaWA(product as never);
    expect(result).toEqual({ method: "aborted" });
  });

  it("navigator.share tidak tersedia: SKIP fetch sama sekali, langsung wa-link (fix: hindari popup diblok karena delay fetch menghabiskan transient activation)", async () => {
    globalThis.fetch = vi.fn();
    navigator.share = undefined as never;
    navigator.canShare = undefined as never;

    const result = await shareProductViaWA(product as never);

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/?text="),
      "_blank",
    );
    expect(result).toEqual({ method: "wa-link" });
  });

  it("fetch foto gagal/timeout tapi navigator.share tersedia: tetap lanjut ke share teks (tidak throw, tidak macet)", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("network down"));
    navigator.share = vi.fn().mockResolvedValue(undefined);
    navigator.canShare = vi.fn().mockReturnValue(true);

    const result = await shareProductViaWA(product as never);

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

      const pending = shareProductViaWA(product as never);
      await vi.advanceTimersByTimeAsync(3000);
      const result = await pending;

      expect(result).toEqual({ method: "share-text" });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("getAdjacentKodes", () => {
  const products = [
    { kode: "A", image: "a.jpg", created_at: "2026-01-01" },
    { kode: "B", image: "b.jpg", created_at: "2026-02-01" },
    { kode: "C", image: "c.jpg", created_at: "2026-03-01" },
  ];

  it("produk di tengah punya prevKode & nextKode", () => {
    const result = getAdjacentKodes(products as never, "B");
    expect(result).toEqual({ prevKode: "C", nextKode: "A", position: 2, total: 3 });
  });

  it("produk pertama (posisi 1) prevKode null", () => {
    const result = getAdjacentKodes(products as never, "C");
    expect(result.prevKode).toBeNull();
    expect(result.nextKode).toBe("B");
    expect(result.position).toBe(1);
  });

  it("produk terakhir nextKode null", () => {
    const result = getAdjacentKodes(products as never, "A");
    expect(result.nextKode).toBeNull();
    expect(result.prevKode).toBe("B");
  });

  it("kode tidak ditemukan mengembalikan prevKode/nextKode null & position 0", () => {
    const result = getAdjacentKodes(products as never, "ZZZ");
    expect(result).toEqual({ prevKode: null, nextKode: null, position: 0, total: 3 });
  });

  it("fallback aman saat products null/undefined", () => {
    expect(getAdjacentKodes(null, "A")).toEqual({
      prevKode: null,
      nextKode: null,
      position: 0,
      total: 0,
    });
  });
});

import { buildProductSeo } from "./utils";

describe("buildProductSeo", () => {
  it("builds the title, canonical and structured data without any price", () => {
    const seo = buildProductSeo({
      kode: "D-1-OSK",
      bahan: "Katun",
      image: "i.jpg",
      warna: ["A", "B"],
      variants: [{ harga: 300000 }, { harga: 250000 }, { harga: 0 }],
    } as never);
    expect(seo.title).toBe("Grosir Busana Muslim Katun D-1-OSK | Deera Indonesia");
    expect(seo.canonical).toBe("https://deera.id/code/D-1-OSK");
    expect(seo.jsonLd["@type"]).toBe("ItemPage");
    expect(seo.jsonLd.image).toEqual(["i.jpg"]);
    expect(seo.description).toContain("2 warna");
    expect(JSON.stringify(seo)).not.toMatch(/300000|250000|price|offers/i);
  });
  it("title kosong bila produk belum ada (useDocumentMeta tidak menerapkan apa pun)", () => {
    const seo = buildProductSeo(null);
    expect(seo.title).toBe("");
    expect(seo.description).toBe("");
    expect(seo.canonical).toBe("");
    expect(seo.image).toBeUndefined();
    expect(seo.jsonLd).toEqual({});
  });
});

describe("getNearbyProducts", () => {
  const products = ["A", "B", "C", "D"].map((kode, i) => ({
    kode,
    image: `${kode}.jpg`,
    created_at: `2026-01-0${9 - i}`,
  })) as never;
  const kodes = (kode: string, limit?: number) =>
    getNearbyProducts(products, kode, limit).map((p) => p.kode);

  it("starts with the next model and wraps around, without the model itself", () => {
    expect(kodes("B")).toEqual(["C", "D", "A"]);
    expect(kodes("D", 2)).toEqual(["A", "B"]);
  });

  it("shows the newest models for an unknown code", () => {
    expect(kodes("ZZZ", 2)).toEqual(["A", "B"]);
    expect(getNearbyProducts(null, "A")).toEqual([]);
  });
});

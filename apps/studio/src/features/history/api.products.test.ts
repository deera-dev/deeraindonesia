import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import {
  ensureProductSet,
  fetchProductColors,
  fetchProductPhotos,
  fetchUngeneratedProducts,
} from "./api";

const invoke = supabase.functions.invoke;

function respond(data) {
  vi.mocked(invoke).mockResolvedValueOnce({ data: { data }, error: null });
}

function expectCall(action, input) {
  expect(invoke).toHaveBeenCalledWith("studio-data", { body: { action, input } });
}

beforeEach(() => vi.clearAllMocks());

describe("fetchProductPhotos", () => {
  it("collects the main, detail and seri photos of a product", async () => {
    const up = "https://res.cloudinary.com/x/image/upload/";
    respond({ image: `${up}a.jpg`, detail: [`${up}b.jpg`, null, `${up}a.jpg`], seri_warna: null });
    const photos = await fetchProductPhotos("D-01");
    expectCall("productPhotos", { kode: "D-01" });
    expect(photos.map((p) => p.label)).toEqual(["Foto Utama", "Foto Detail 1"]);
    expect(photos[0].thumb).toContain("/image/upload/w_240,c_limit,f_auto,q_auto/a.jpg");
  });

  it("returns nothing when the product is missing", async () => {
    respond(null);
    expect(await fetchProductPhotos("D-99")).toEqual([]);
  });
});

describe("fetchProductColors", () => {
  it("reads the colours of the exact code only", async () => {
    const other = { kode: "D-010", warna: ["PUTIH"], image: null };
    respond([other, { kode: "D-01", warna: ["HITAM", "NAVY"], image: null }]);
    expect(await fetchProductColors("D-01")).toEqual(["HITAM", "NAVY"]);
    respond([other]);
    expect(await fetchProductColors("D-01")).toEqual([]);
  });
});

describe("fetchUngeneratedProducts", () => {
  it("returns the products the server found", async () => {
    respond([{ kode: "D-01", bahan: "Ceruti", image: "https://img/1.jpg" }]);
    expect(await fetchUngeneratedProducts()).toEqual([
      { kode: "D-01", bahan: "Ceruti", image: "https://img/1.jpg" },
    ]);
    expectCall("ungeneratedProducts", {});
  });

  it("shows the server's message on error", async () => {
    const context = new Response(JSON.stringify({ error: "boom" }), { status: 400 });
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: { context } });
    await expect(fetchUngeneratedProducts()).rejects.toThrow("boom");
  });
});

describe("ensureProductSet", () => {
  it("returns the id of the set the server opened", async () => {
    respond({ id: "s-new" });
    expect(await ensureProductSet("D-01")).toBe("s-new");
    expectCall("ensureProductSet", { kode: "D-01" });
  });

  it("gives a friendly error when the server says nothing", async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: new Error("net") });
    await expect(ensureProductSet("D-01")).rejects.toThrow("Gagal membuka produk. Coba lagi.");
  });
});

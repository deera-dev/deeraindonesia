import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const results = [];
  const makeChain = () => {
    const chain = {};
    for (const m of ["select", "eq", "is", "not", "neq", "order", "limit", "insert"]) {
      chain[m] = vi.fn().mockReturnValue(chain);
    }
    const next = () => results.shift() ?? { data: null, error: null };
    chain.maybeSingle = vi.fn(() => Promise.resolve(next()));
    chain.single = vi.fn(() => Promise.resolve(next()));
    chain.then = (resolve) => resolve(next());
    return chain;
  };
  const chains = [];
  return {
    supabase: {
      from: vi.fn(() => {
        const c = makeChain();
        chains.push(c);
        return c;
      }),
      _results: results,
      _chains: chains,
    },
  };
});

import { supabase } from "@deera/shared/lib/supabase";
import { ensureProductSet, fetchProductPhotos, fetchUngeneratedProducts } from "./api";

const queue = (...items) => supabase._results.push(...items);

beforeEach(() => {
  vi.clearAllMocks();
  supabase._results.length = 0;
  supabase._chains.length = 0;
});

describe("fetchProductPhotos", () => {
  it("collects the main, detail and seri photos of a product", async () => {
    const up = "https://res.cloudinary.com/x/image/upload/";
    queue({
      data: { image: `${up}a.jpg`, detail: [`${up}b.jpg`, null, `${up}a.jpg`], seri_warna: null },
      error: null,
    });
    const photos = await fetchProductPhotos("D-01");
    expect(supabase.from).toHaveBeenCalledWith("products");
    expect(supabase._chains[0].eq).toHaveBeenCalledWith("kode", "D-01");
    expect(photos.map((p) => p.label)).toEqual(["Foto Utama", "Foto Detail 1"]);
    expect(photos[0].thumb).toContain("/image/upload/w_240,c_limit,f_auto,q_auto/a.jpg");
  });

  it("returns nothing when the product is missing", async () => {
    queue({ data: null, error: null });
    expect(await fetchProductPhotos("D-99")).toEqual([]);
  });
});

describe("fetchUngeneratedProducts", () => {
  it("keeps only products with a photo and no generation set", async () => {
    queue(
      {
        data: [
          { kode: "D-02", nama: "Dua", image: "https://img/2.jpg" },
          { kode: "D-01", nama: null, image: "https://img/1.jpg" },
        ],
        error: null,
      },
      { data: [{ product_kode: "D-02" }, { product_kode: null }], error: null },
    );
    const res = await fetchUngeneratedProducts();
    expect(res).toEqual([{ kode: "D-01", nama: null, image: "https://img/1.jpg" }]);
    expect(supabase._chains[0].not).toHaveBeenCalledWith("image", "is", null);
  });

  it("throws when a read fails", async () => {
    queue({ data: null, error: new Error("boom") }, { data: [], error: null });
    await expect(fetchUngeneratedProducts()).rejects.toThrow("boom");
  });
});

describe("ensureProductSet", () => {
  it("reuses an existing empty set", async () => {
    queue({ data: { id: "s-old" }, error: null });
    expect(await ensureProductSet("D-01")).toBe("s-old");
    expect(supabase._chains[0].is).toHaveBeenCalledWith("model_id", null);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("creates a finished empty set when none exists", async () => {
    queue({ data: null, error: null }, { data: { id: "s-new" }, error: null });
    expect(await ensureProductSet("D-01")).toBe("s-new");
    expect(supabase._chains[1].insert).toHaveBeenCalledWith({
      product_kode: "D-01",
      product_images: { front: "" },
      status: "completed",
    });
  });
});

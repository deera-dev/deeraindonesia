import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of ["select", "or", "order", "limit"]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve) => resolve({ data: [], error: null });
  return {
    supabase: {
      from: vi.fn().mockReturnValue(chain),
      functions: { invoke: vi.fn() },
      _chain: chain,
    },
  };
});

import { supabase } from "@deera/shared/lib/supabase";
import { pollGenerateSet, searchProducts, startGenerateSet } from "./api";

const chain = supabase._chain;

beforeEach(() => {
  vi.clearAllMocks();
  chain.then = (resolve) => resolve({ data: [], error: null });
});

describe("startGenerateSet", () => {
  it("calls the generateSet action and returns the set id", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    const payload = { modelId: "m1", poseId: "p1", productImages: { front: "f" } };
    const res = await startGenerateSet(payload);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "generateSet", input: payload },
    });
    expect(res.generationSetId).toBe("s1");
  });
});

describe("pollGenerateSet", () => {
  it("calls the poll action with the set id", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: {
        data: {
          status: "processing",
          totalCost: 0,
          generations: [
            {
              id: "g1",
              image_role: "utama",
              status: "processing",
              variant_warna: null,
              output_image_url: null,
              output_thumb_url: null,
              error_message: null,
            },
          ],
        },
      },
      error: null,
    });
    const res = await pollGenerateSet("s1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "poll", input: { setId: "s1" } },
    });
    expect(res.generations).toHaveLength(1);
  });
});

describe("searchProducts", () => {
  it("orders by position when the search is empty", async () => {
    chain.then = (resolve) =>
      resolve({
        data: [{ kode: "D-01-OSK", nama: "Gamis", warna: ["HITAM"], image: null }],
        error: null,
      });
    const res = await searchProducts("  ");
    expect(supabase.from).toHaveBeenCalledWith("products");
    expect(chain.or).not.toHaveBeenCalled();
    expect(chain.order).toHaveBeenCalledWith("position", { ascending: true });
    expect(chain.limit).toHaveBeenCalledWith(30);
    expect(res[0].kode).toBe("D-01-OSK");
  });

  it("searches kode and nama with a cleaned term", async () => {
    await searchProducts("D-07,(x)");
    expect(chain.or).toHaveBeenCalledWith("kode.ilike.%D-07  x%,nama.ilike.%D-07  x%");
    expect(chain.order).toHaveBeenCalledWith("kode");
  });

  it("treats invalid warna as null", async () => {
    chain.then = (resolve) =>
      resolve({ data: [{ kode: "A", nama: "B", warna: "bukan-array", image: null }], error: null });
    const res = await searchProducts("");
    expect(res[0].warna).toBeNull();
  });

  it("throws the supabase error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("boom") });
    await expect(searchProducts("")).rejects.toThrow("boom");
  });
});

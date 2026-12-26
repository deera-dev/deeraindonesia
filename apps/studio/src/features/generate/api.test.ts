import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { pollGenerateSet, searchProducts, startGenerateSet } from "./api";

beforeEach(() => vi.clearAllMocks());

describe("startGenerateSet", () => {
  it("calls the generateSet action and returns the set id", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    const payload = { modelId: "m1", poseId: "p1", productImages: { front: "f" } };
    const res = await startGenerateSet(payload as never);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "generateSet", input: payload },
    });
    expect(res.generationSetId).toBe("s1");
  });
});

describe("pollGenerateSet", () => {
  it("calls the poll action with the set id", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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
  function respond(data) {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: { data }, error: null });
  }

  it("asks the server with a cleaned term and the page limit", async () => {
    respond([{ kode: "D-01-OSK", nama: "Gamis", warna: ["HITAM"], image: null }]);
    const res = await searchProducts("D-07,(x)");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-data", {
      body: { action: "generateProducts", input: { search: "D-07  x", limit: 30 } },
    });
    expect(res[0].kode).toBe("D-01-OSK");
  });

  it("treats invalid warna as null", async () => {
    respond([{ kode: "A", nama: "B", warna: "bukan-array", image: null }]);
    const res = await searchProducts("");
    expect(res[0].warna).toBeNull();
  });

  it("shows the server's message on error", async () => {
    const context = new Response(JSON.stringify({ error: "boom" }), { status: 400 });
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: { context } });
    await expect(searchProducts("")).rejects.toThrow("boom");
  });
});

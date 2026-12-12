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
import { publishGenerationSet, searchTransferTargets, transferGenerationSet } from "./api";

const chain = supabase._chain;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("publishGenerationSet", () => {
  it("calls the publish action", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { publishedAt: "2026-01-01" } },
      error: null,
    });
    const imageIds = { utama: "u", detail: [], seri: [] };
    const res = await publishGenerationSet({ generationSetId: "s1", imageIds });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-publish", {
      body: { action: "publish", input: { generationSetId: "s1", imageIds } },
    });
    expect(res.publishedAt).toBe("2026-01-01");
  });
});

describe("transferGenerationSet", () => {
  it("calls the transfer action and parses the result", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: {
        data: { oldKode: "D-01", newKode: "D-02", newNama: "Baru", republished: false },
      },
      error: null,
    });
    const res = await transferGenerationSet({ generationSetId: "s1", newKode: "D-02" });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-publish", {
      body: { action: "transfer", input: { generationSetId: "s1", newKode: "D-02" } },
    });
    expect(res.newKode).toBe("D-02");
    expect(res.republishSkippedReason).toBeNull();
  });
});

describe("searchTransferTargets", () => {
  it("returns nothing for an empty term", async () => {
    expect(await searchTransferTargets("  ", "D-01")).toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("excludes the current kode", async () => {
    chain.then = (resolve) =>
      resolve({
        data: [
          { kode: "D-01", nama: "Lama" },
          { kode: "D-02", nama: "Baru" },
        ],
        error: null,
      });
    const res = await searchTransferTargets("D-0", "D-01");
    expect(supabase.from).toHaveBeenCalledWith("products");
    expect(res).toEqual([{ kode: "D-02", nama: "Baru" }]);
  });
});

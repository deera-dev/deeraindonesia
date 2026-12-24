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
import {
  addSeriToSet,
  createCollage,
  finishLineup,
  publishGenerationSet,
  regenerateGeneration,
  searchTransferTargets,
  startLineup,
  transferGenerationSet,
} from "./api";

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

describe("addSeriToSet", () => {
  it("calls the addSeri action", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    const seriEntries = [{ warna: "Navy", image: "https://a.jpg" }];
    const res = await addSeriToSet({ setId: "s1", seriEntries });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "addSeri", input: { setId: "s1", seriEntries } },
    });
    expect(res.generationSetId).toBe("s1");
  });

  it("shows the server message on failure", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: {
        message: "x",
        context: { json: async () => ({ error: "Set ini masih diproses." }) },
      },
    });
    await expect(addSeriToSet({ setId: "s1", seriEntries: [] })).rejects.toThrow();
  });
});

describe("regenerateGeneration", () => {
  it("calls the regenerate action", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    const input = { generationId: "g1", note: "kerah", referenceImageUrls: [] };
    const res = await regenerateGeneration(input);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "regenerate", input },
    });
    expect(res.generationSetId).toBe("s1");
  });

  it("sends the background choice as mode and preset id", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    await regenerateGeneration({
      generationId: "g1",
      referenceImageUrls: [],
      background: { mode: "preset", presetId: "p1" },
    });
    expect(supabase.functions.invoke.mock.calls[0][1].body.input).toEqual({
      generationId: "g1",
      referenceImageUrls: [],
      backgroundMode: "preset",
      backgroundPresetId: "p1",
    });
  });
});

describe("createCollage", () => {
  it("sends generated photos as ids and product photos as urls", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { generationId: "k1", imageUrl: "https://img/k1.png" } },
      error: null,
    });
    const res = await createCollage({
      setId: "s1",
      left: { generationId: "g1" },
      right: { imageUrl: "https://res/p.jpg" },
      showInfo: false,
    });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-template", {
      body: {
        action: "collage",
        input: {
          setId: "s1",
          leftGenerationId: "g1",
          rightImageUrl: "https://res/p.jpg",
          kode: undefined,
          size: undefined,
          showInfo: false,
        },
      },
    });
    expect(res.generationId).toBe("k1");
  });
});

describe("lineup", () => {
  it("starts a lineup and returns the request id", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { requestId: "r1" } },
      error: null,
    });
    const colors = [
      { warna: "HITAM", image: "https://img/h.jpg" },
      { warna: "NAVY", image: "https://img/n.jpg" },
    ];
    expect(await startLineup({ setId: "s1", colors, style: "hanger", styleNote: " " })).toBe("r1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-template", {
      body: {
        action: "lineupStart",
        input: { setId: "s1", colors, style: "hanger", styleNote: undefined },
      },
    });
  });

  it("checks whether the lineup is finished", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { status: "completed", generationId: "g1", imageUrl: "https://img/l.png" } },
      error: null,
    });
    const res = await finishLineup({ setId: "s1", requestId: "r1", style: "vertical" });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-template", {
      body: { action: "lineupFinish", input: { setId: "s1", requestId: "r1", style: "vertical" } },
    });
    expect(res.imageUrl).toBe("https://img/l.png");
  });
});

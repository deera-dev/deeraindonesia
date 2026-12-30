import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import {
  addSeriToSet,
  createCollage,
  deleteGeneration,
  finishLineup,
  publishGenerationSet,
  regenerateGeneration,
  searchTransferTargets,
  startLineup,
  transferGenerationSet,
} from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("publishGenerationSet", () => {
  it("calls the publish action", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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

describe("deleteGeneration", () => {
  it("calls the deleteGeneration action", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { deleted: "g1" } },
      error: null,
    });
    const res = await deleteGeneration("g1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-publish", {
      body: { action: "deleteGeneration", input: { generationId: "g1" } },
    });
    expect(res.deleted).toBe("g1");
  });
});

describe("transferGenerationSet", () => {
  it("calls the transfer action and parses the result", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: {
        data: { oldKode: "D-01", newKode: "D-02", republished: false },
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
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });

  it("excludes the current kode", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: {
        data: [{ kode: "D-01" }, { kode: "D-02" }],
      },
      error: null,
    });
    const res = await searchTransferTargets("D-0", "D-01");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-data", {
      body: { action: "transferTargets", input: { search: "D-0", limit: 9 } },
    });
    expect(res).toEqual([{ kode: "D-02" }]);
  });
});

describe("addSeriToSet", () => {
  it("calls the addSeri action", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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

  it("sends no background when it stays the same", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    await regenerateGeneration({
      generationId: "g1",
      referenceImageUrls: [],
      background: { mode: "keep" },
    });
    const { input } = vi.mocked(supabase.functions.invoke).mock.calls[0]![1]!.body as {
      input: Record<string, unknown>;
    };
    expect(input.backgroundMode).toBeUndefined();
  });

  it("sends the background choice as mode and preset id", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { generationSetId: "s1" } },
      error: null,
    });
    await regenerateGeneration({
      generationId: "g1",
      referenceImageUrls: [],
      background: { mode: "preset", presetId: "p1" },
    });
    expect(
      (vi.mocked(supabase.functions.invoke).mock.calls[0]![1]!.body as { input: unknown }).input,
    ).toEqual({
      generationId: "g1",
      referenceImageUrls: [],
      backgroundMode: "preset",
      backgroundPresetId: "p1",
    });
  });
});

describe("createCollage", () => {
  it("sends generated photos as ids and product photos as urls", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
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

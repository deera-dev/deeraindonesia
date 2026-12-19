import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of ["select", "order", "limit"]) chain[m] = vi.fn().mockReturnValue(chain);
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
  fetchFreeformHistory,
  pollFreeform,
  startComboPhoto,
  startFreeform,
  startMarketingPhoto,
} from "./api";

const chain = supabase._chain;

beforeEach(() => vi.clearAllMocks());

describe("fetchFreeformHistory", () => {
  it("reads the newest 24 rows", async () => {
    const row = {
      id: "f1",
      prompt: "kopi",
      status: "completed",
      output_image_url: "https://img/f1.png",
      output_thumb_url: null,
      error_message: null,
      created_at: "2026-12-19T00:00:00Z",
    };
    chain.then = (resolve) => resolve({ data: [row], error: null });
    const items = await fetchFreeformHistory();
    expect(supabase.from).toHaveBeenCalledWith("freeform_generations");
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(chain.limit).toHaveBeenCalledWith(24);
    expect(items).toEqual([row]);
  });

  it("throws the database error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("boom") });
    await expect(fetchFreeformHistory()).rejects.toThrow("boom");
  });
});

describe("start and poll", () => {
  it("starts a generation and returns its id", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({ data: { data: { id: "f1" } }, error: null });
    const req = { prompt: "kopi", referenceImageUrls: [], aspectRatio: "1:1" };
    expect(await startFreeform(req)).toBe("f1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-freeform", {
      body: { action: "start", input: req },
    });
  });

  it("starts a marketing photo from one product photo", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({ data: { data: { id: "m1" } }, error: null });
    expect(
      await startMarketingPhoto({
        sourceImageUrl: "https://img/a.jpg",
        sceneDescription: " garden ",
      }),
    ).toBe("m1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-freeform", {
      body: {
        action: "marketing",
        input: { sourceImageUrl: "https://img/a.jpg", sceneDescription: "garden" },
      },
    });
  });

  it("starts a combo photo from several product photos", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({ data: { data: { id: "c1" } }, error: null });
    const urls = ["https://img/a.jpg", "https://img/b.jpg"];
    expect(await startComboPhoto({ sourceImageUrls: urls, sceneDescription: " tea " })).toBe("c1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-freeform", {
      body: { action: "combo", input: { sourceImageUrls: urls, sceneDescription: "tea" } },
    });
  });

  it("polls a generation", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: {
        data: {
          id: "f1",
          status: "processing",
          output_image_url: null,
          output_thumb_url: null,
          error_message: null,
        },
      },
      error: null,
    });
    const res = await pollFreeform("f1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-freeform", {
      body: { action: "poll", input: { id: "f1" } },
    });
    expect(res.status).toBe("processing");
  });
});

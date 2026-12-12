import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of ["select", "order", "ilike", "range", "update", "delete", "eq", "neq"]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve) => resolve({ data: null, error: null, count: null });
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
  deleteContentPost,
  fetchContentPosts,
  generateCaption,
  scheduleContentPost,
  updateContentPost,
} from "./api";

const chain = supabase._chain;
const respond = (res) => {
  chain.then = (resolve) => resolve({ data: null, error: null, count: null, ...res });
};

const post = {
  id: "p1",
  product_kode: "D-01-OSK",
  image_urls: ["https://img/1.jpg"],
  content_type: "feed_single",
  theme: "promo",
  caption: "Halo",
  hashtags: ["#deera"],
  scheduled_at: null,
  status: "draft",
  published_at: null,
  error_message: null,
  created_at: "2026-12-01T00:00:00Z",
};

beforeEach(() => vi.clearAllMocks());

describe("fetchContentPosts", () => {
  it("reads one page newest first and filters by kode", async () => {
    respond({ data: [post], count: 12 });
    const res = await fetchContentPosts({ search: " d-01 ", page: 1 });
    expect(supabase.from).toHaveBeenCalledWith("content_posts");
    expect(chain.ilike).toHaveBeenCalledWith("product_kode", "%d-01%");
    expect(chain.range).toHaveBeenCalledWith(10, 19);
    expect(res).toEqual({ posts: [post], total: 12 });
  });

  it("skips the filter without a search term and throws on error", async () => {
    respond({ data: [], count: 0 });
    await fetchContentPosts({ search: "", page: 0 });
    expect(chain.ilike).not.toHaveBeenCalled();
    respond({ error: new Error("fail") });
    await expect(fetchContentPosts({ search: "", page: 0 })).rejects.toThrow("fail");
  });
});

describe("updates", () => {
  it("saves caption and hashtags only on posts that are not published", async () => {
    respond({ data: [{ id: "p1" }] });
    await updateContentPost({ id: "p1", caption: "Baru", hashtags: ["#a"] });
    expect(chain.update).toHaveBeenCalledWith(
      expect.objectContaining({
        caption: "Baru",
        hashtags: ["#a"],
        updated_at: expect.any(String),
      }),
    );
    expect(chain.neq).toHaveBeenCalledWith("status", "published");
  });

  it("refuses an empty caption without calling the database", async () => {
    await expect(updateContentPost({ id: "p1", caption: "  ", hashtags: [] })).rejects.toThrow(
      "Caption tidak boleh kosong.",
    );
    expect(chain.update).not.toHaveBeenCalled();
  });

  it("reports when the post is already published", async () => {
    respond({ data: [] });
    await expect(updateContentPost({ id: "p1", caption: "x", hashtags: [] })).rejects.toThrow(
      /sudah diterbitkan/,
    );
  });

  it("sets status from the schedule", async () => {
    respond({ data: [{ id: "p1" }] });
    await scheduleContentPost({ id: "p1", scheduledAt: "2026-12-20T02:30:00.000Z" });
    expect(chain.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ scheduled_at: "2026-12-20T02:30:00.000Z", status: "scheduled" }),
    );
    await scheduleContentPost({ id: "p1", scheduledAt: null });
    expect(chain.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ scheduled_at: null, status: "draft" }),
    );
  });
});

describe("deleteContentPost", () => {
  it("deletes only unpublished posts", async () => {
    respond({ data: [{ id: "p1" }] });
    await deleteContentPost("p1");
    expect(chain.delete).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith("id", "p1");
    expect(chain.neq).toHaveBeenCalledWith("status", "published");
  });

  it("reports when nothing was deleted and throws on error", async () => {
    respond({ data: [] });
    await expect(deleteContentPost("p1")).rejects.toThrow(/sudah diterbitkan/);
    respond({ error: new Error("rls") });
    await expect(deleteContentPost("p1")).rejects.toThrow("rls");
  });
});

describe("generateCaption", () => {
  const req = { productKode: "D-01-OSK", theme: null, contentType: "reel" };

  it("calls the caption action with a default theme", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { caption: "Halo", hashtags: ["#deera"] } },
      error: null,
    });
    await expect(generateCaption(req)).resolves.toEqual({ caption: "Halo", hashtags: ["#deera"] });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "caption",
        input: { productKode: "D-01-OSK", theme: "produk_highlight", contentType: "reel" },
      },
    });
  });

  it("shows the function's own error message", async () => {
    const context = new Response(JSON.stringify({ error: "Produk tidak ditemukan." }), {
      status: 400,
    });
    supabase.functions.invoke.mockResolvedValueOnce({ data: null, error: { context } });
    await expect(generateCaption(req)).rejects.toThrow("Produk tidak ditemukan.");
  });

  it("falls back to a plain message for network errors and bad output", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({ data: null, error: new Error("fetch") });
    await expect(generateCaption(req)).rejects.toThrow(/Gagal membuat caption AI/);
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { caption: "" } },
      error: null,
    });
    await expect(generateCaption(req)).rejects.toThrow(/Gagal membuat caption AI/);
  });
});

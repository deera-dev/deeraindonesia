import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of [
    "select",
    "order",
    "ilike",
    "range",
    "update",
    "delete",
    "eq",
    "neq",
    "limit",
    "or",
    "insert",
    "not",
  ]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve) => resolve({ data: null, error: null, count: null });
  return {
    supabase: {
      from: vi.fn().mockReturnValue(chain),
      functions: { invoke: vi.fn() },
      auth: { getUser: vi.fn(async () => ({ data: { user: { email: "denny@deera.id" } } })) },
      _chain: chain,
    },
  };
});

import { supabase } from "@deera/shared/lib/supabase";
import {
  checkInstagramPublish,
  checkVideo,
  createContentPost,
  createPoster,
  deleteContentPost,
  fetchContentPosts,
  fetchInstagramStatus,
  generateCalendar,
  generateCaption,
  publishToInstagram,
  scheduleContentPost,
  searchProducts,
  startVideo,
  suggestBottomCaption,
  suggestGroupStoryboard,
  suggestHeadline,
  suggestStoryboard,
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

describe("searchProducts", () => {
  it("searches by code or name and parses photos", async () => {
    respond({
      data: [{ kode: "D-01", nama: "Gamis", image: null, detail: "bad", warna_images: null }],
    });
    const products = await searchProducts(" gam(is) ");
    expect(supabase.from).toHaveBeenCalledWith("products");
    expect(chain.or).toHaveBeenCalledWith("kode.ilike.%gamis%,nama.ilike.%gamis%");
    expect(products[0].detail).toBeNull();
  });

  it("lists latest products without a search and throws on error", async () => {
    respond({ data: [] });
    await searchProducts("");
    expect(chain.or).not.toHaveBeenCalled();
    respond({ error: new Error("rls") });
    await expect(searchProducts("")).rejects.toThrow("rls");
  });
});

describe("createContentPost", () => {
  const draft = {
    productKode: "D-01",
    imageUrls: ["a.jpg"],
    contentType: "feed_single",
    theme: "promo",
    caption: "  Halo  ",
    hashtags: ["#deera"],
    extraNotes: " ",
  };

  it("inserts a draft with the user's email", async () => {
    respond({});
    await createContentPost(draft);
    expect(chain.insert).toHaveBeenCalledWith({
      product_kode: "D-01",
      image_urls: ["a.jpg"],
      content_type: "feed_single",
      theme: "promo",
      caption: "Halo",
      hashtags: ["#deera"],
      extra_notes: null,
      scheduled_at: null,
      video_url: null,
      status: "draft",
      created_by_email: "denny@deera.id",
    });
  });

  it("inserts a scheduled post when a time is given", async () => {
    respond({});
    await createContentPost({ ...draft, scheduledAt: "2027-01-04T09:00:00+07:00" });
    expect(chain.insert.mock.calls[0][0]).toMatchObject({
      scheduled_at: "2027-01-04T09:00:00+07:00",
      status: "scheduled",
    });
  });

  it("refuses an empty caption or no photo and throws on error", async () => {
    await expect(createContentPost({ ...draft, caption: " " })).rejects.toThrow(/Caption/);
    await expect(createContentPost({ ...draft, imageUrls: [] })).rejects.toThrow(/foto/);
    respond({ error: new Error("rls") });
    await expect(createContentPost(draft)).rejects.toThrow("rls");
  });
});

describe("createPoster", () => {
  it("calls the poster action", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { url: "https://img/p.png" } },
      error: null,
    });
    const req = {
      photoUrl: "https://img/a.jpg",
      headline: [{ text: "Anggun", script: false }],
      colors: [],
    };
    const res = await createPoster(req);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-template", {
      body: { action: "poster", input: req },
    });
    expect(res.url).toBe("https://img/p.png");
  });
});

describe("suggestHeadline", () => {
  it("calls the headline action with a known theme", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { headline: [{ text: "Anggun", script: false }] } },
      error: null,
    });
    const res = await suggestHeadline({ productKode: "D-01", theme: "promo", extraNotes: " " });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "headline",
        input: { productKode: "D-01", theme: "promo", extraNotes: undefined },
      },
    });
    expect(res.headline[0].text).toBe("Anggun");
  });
});

describe("suggestBottomCaption", () => {
  it("calls the bottomCaption action with the current headline", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { bottomCaption: "Pelan saja." } },
      error: null,
    });
    const res = await suggestBottomCaption({
      productKode: "D-01",
      theme: "promo",
      headlineText: " Anggun ",
    });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "bottomCaption",
        input: {
          productKode: "D-01",
          theme: "promo",
          extraNotes: undefined,
          headlineText: "Anggun",
        },
      },
    });
    expect(res.bottomCaption).toBe("Pelan saja.");
  });

  it("rejects an empty answer", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { bottomCaption: "" } },
      error: null,
    });
    await expect(suggestBottomCaption({ productKode: "D-01", theme: "promo" })).rejects.toThrow();
  });
});

describe("suggestGroupStoryboard", () => {
  it("asks for scenes with every product together", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { scenes: [{ label: "A", sceneIdea: "a" }] } },
      error: null,
    });
    await suggestGroupStoryboard({
      productKodes: ["D-01", "D-02"],
      theme: "promo",
      extraNotes: "x",
      sceneCount: 2,
    });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "groupStoryboard",
        input: { productKodes: ["D-01", "D-02"], theme: "promo", extraNotes: "x", sceneCount: 2 },
      },
    });
  });
});

describe("suggestStoryboard", () => {
  it("asks for one scene per photo", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { scenes: [{ label: "A", sceneIdea: "a" }] } },
      error: null,
    });
    const res = await suggestStoryboard({ productKode: "D-01", theme: "promo", sceneCount: 3 });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "storyboard",
        input: { productKode: "D-01", theme: "promo", extraNotes: undefined, sceneCount: 3 },
      },
    });
    expect(res.scenes).toHaveLength(1);
  });
});

describe("generateCalendar", () => {
  it("writes a caption and a scheduled post for each date, and keeps going after a failure", async () => {
    respond({ data: [{ kode: "D-01", image: "a.jpg" }] });
    supabase.functions.invoke
      .mockResolvedValueOnce({ data: { data: { caption: "Satu", hashtags: [] } }, error: null })
      .mockResolvedValueOnce({ data: null, error: new Error("x") })
      .mockResolvedValue({ data: { data: { caption: "Lagi", hashtags: ["#d"] } }, error: null });
    const progress = [];
    const res = await generateCalendar({ month: "2027-02", postsPerWeek: 1 }, (p) =>
      progress.push(p),
    );
    expect(chain.not).toHaveBeenCalledWith("image", "is", null);
    expect(res.created).toBe(3);
    expect(res.failed).toEqual([
      {
        productKode: "D-01",
        scheduledAt: "2027-02-10T09:00:00+07:00",
        error: "Gagal membuat caption AI. Coba lagi sebentar lagi.",
      },
    ]);
    expect(progress[0]).toEqual({ done: 0, total: 4 });
    expect(progress.at(-1)).toEqual({ done: 4, total: 4 });
    expect(chain.insert.mock.calls[0][0]).toMatchObject({
      product_kode: "D-01",
      image_urls: ["a.jpg"],
      theme: "brand_awareness",
      caption: "Satu",
      status: "scheduled",
      scheduled_at: "2027-02-03T09:00:00+07:00",
    });
  });

  it("stops when no product has a photo", async () => {
    respond({ data: [] });
    await expect(generateCalendar({ month: "2027-02", postsPerWeek: 3 })).rejects.toThrow(
      "Belum ada produk",
    );
  });
});

describe("video", () => {
  it("starts the clips and checks their status", async () => {
    const job = {
      requestId: "r1",
      sourceUrl: "https://a.jpg",
      status: "queued",
      clipUrl: null,
    };
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { clipJobs: [job] } },
      error: null,
    });
    const req = { sourceImageUrls: ["https://a.jpg"], prompt: "jalan", durationPerClipSeconds: 5 };
    expect(await startVideo(req)).toEqual([job]);
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-video", {
      body: { action: "start", input: req },
    });

    const status = {
      videoStatus: "completed",
      videoUrl: "https://v.mp4",
      errorMessage: null,
      clipJobs: [job],
      mergeRequestId: null,
    };
    supabase.functions.invoke.mockResolvedValueOnce({ data: { data: status }, error: null });
    expect(await checkVideo({ clipJobs: [job], mergeRequestId: null })).toEqual(status);
  });

  it("saves the video url with a reel", async () => {
    respond({});
    await createContentPost({
      productKode: "D-01",
      imageUrls: ["a.jpg"],
      contentType: "reel",
      theme: "promo",
      caption: "Halo",
      hashtags: [],
      extraNotes: "",
      videoUrl: "https://v.mp4",
    });
    expect(chain.insert.mock.calls[0][0].video_url).toBe("https://v.mp4");
  });
});

describe("Instagram", () => {
  it("reads the connection status", async () => {
    supabase.functions.invoke.mockResolvedValueOnce({
      data: { data: { configured: false, accountMasked: null } },
      error: null,
    });
    expect(await fetchInstagramStatus()).toEqual({ configured: false, accountMasked: null });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-content-publish", {
      body: { action: "status", input: {} },
    });
  });

  it("publishes a post and checks a reel", async () => {
    supabase.functions.invoke
      .mockResolvedValueOnce({
        data: { data: { status: "processing", containerId: "c1" } },
        error: null,
      })
      .mockResolvedValueOnce({
        data: { data: { status: "published", mediaId: "m1" } },
        error: null,
      });
    expect((await publishToInstagram("p1")).containerId).toBe("c1");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-content-publish", {
      body: { action: "publish", input: { postId: "p1" } },
    });
    expect((await checkInstagramPublish({ postId: "p1", containerId: "c1" })).status).toBe(
      "published",
    );
    expect(supabase.functions.invoke).toHaveBeenLastCalledWith("studio-content-publish", {
      body: { action: "publishCheck", input: { postId: "p1", containerId: "c1" } },
    });
  });
});

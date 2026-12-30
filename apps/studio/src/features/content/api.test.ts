import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const ai = vi.fn();
  const data = vi.fn();
  const invoke = vi.fn((name, opts) =>
    name === "studio-data" ? data(opts.body.action, opts.body.input) : ai(name, opts),
  );
  return { supabase: { functions: { invoke }, _ai: ai, _data: data } };
});

import { supabase } from "@deera/shared/lib/supabase";
import {
  checkInstagramPublish,
  checkVideo,
  createContentPost,
  createPoster,
  deleteContentPost,
  fetchContentPostPages,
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
  suggestVideoMotion,
  updateContentPost,
} from "./api";

const ai = (supabase as unknown as Record<string, unknown>)._ai as ReturnType<typeof vi.fn>;
const data = (supabase as unknown as Record<string, unknown>)._data as ReturnType<typeof vi.fn>;
const respond = (value) => data.mockResolvedValueOnce({ data: { data: value }, error: null });
const fail = (message) =>
  data.mockResolvedValueOnce({
    data: null,
    error: { context: new Response(JSON.stringify({ error: message }), { status: 400 }) },
  });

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

beforeEach(() => {
  vi.clearAllMocks();
  ai.mockReset();
  data.mockReset();
  data.mockResolvedValue({ data: { data: { ok: true } }, error: null });
});

describe("fetchContentPosts", () => {
  it("asks the server for one page with a cleaned search", async () => {
    respond({ posts: [post], total: 12 });
    const res = await fetchContentPosts({ search: " d-01 ", page: 1 });
    expect(data).toHaveBeenCalledWith("contentPosts", { search: "d-01", page: 1, pageSize: 50 });
    expect(res).toEqual({ posts: [post], total: 12 });
  });

  it("shows the server's message on error", async () => {
    fail("fail");
    await expect(fetchContentPosts({ search: "", page: 0 })).rejects.toThrow("fail");
  });
});

describe("fetchContentPostPages", () => {
  const many = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ ...post, id: `p${from + i}` }));

  it("loads every page, so an old post that is due today is in", async () => {
    respond({ posts: many(0, 50), total: 101 });
    respond({ posts: many(50, 50), total: 101 });
    respond({ posts: [{ ...post, id: "old", scheduled_at: "2026-12-29T02:00:00Z" }], total: 101 });
    const res = await fetchContentPostPages({ search: "", maxPages: 10 });
    expect(data.mock.calls.slice(-3).map(([, input]) => input.page)).toEqual([0, 1, 2]);
    expect(res.posts).toHaveLength(101);
    expect(res.posts.at(-1)?.id).toBe("old");
  });

  it("stops at the limit and keeps the real total", async () => {
    data.mockClear();
    respond({ posts: many(0, 50), total: 900 });
    respond({ posts: many(50, 50), total: 900 });
    const res = await fetchContentPostPages({ search: "", maxPages: 2 });
    expect(data).toHaveBeenCalledTimes(2);
    expect(res.posts).toHaveLength(100);
    expect(res.total).toBe(900);
  });

  it("counts a post once when the pages shifted while loading", async () => {
    respond({ posts: many(0, 50), total: 60 });
    respond({ posts: many(49, 11), total: 61 });
    const res = await fetchContentPostPages({ search: "", maxPages: 10 });
    expect(res.posts).toHaveLength(60);
  });
});

describe("updates", () => {
  it("sends the new caption and hashtags", async () => {
    await updateContentPost({ id: "p1", caption: "Baru", hashtags: ["#a"] });
    expect(data).toHaveBeenCalledWith("updatePost", {
      id: "p1",
      caption: "Baru",
      hashtags: ["#a"],
    });
  });

  it("refuses an empty caption without calling the server", async () => {
    await expect(updateContentPost({ id: "p1", caption: "  ", hashtags: [] })).rejects.toThrow(
      "Caption tidak boleh kosong.",
    );
    expect(data).not.toHaveBeenCalled();
  });

  it("shows when the post is already published", async () => {
    fail("Konten yang sudah diterbitkan tidak bisa diubah atau dihapus.");
    await expect(updateContentPost({ id: "p1", caption: "x", hashtags: [] })).rejects.toThrow(
      /sudah diterbitkan/,
    );
  });

  it("sends the schedule", async () => {
    await scheduleContentPost({ id: "p1", scheduledAt: "2026-12-20T02:30:00.000Z" });
    expect(data).toHaveBeenLastCalledWith("updatePost", {
      id: "p1",
      scheduledAt: "2026-12-20T02:30:00.000Z",
    });
    await scheduleContentPost({ id: "p1", scheduledAt: null });
    expect(data).toHaveBeenLastCalledWith("updatePost", { id: "p1", scheduledAt: null });
  });
});

describe("deleteContentPost", () => {
  it("asks the server to delete by id", async () => {
    await deleteContentPost("p1");
    expect(data).toHaveBeenCalledWith("deletePost", { id: "p1" });
  });

  it("shows the server's message on error", async () => {
    fail("Konten yang sudah diterbitkan tidak bisa diubah atau dihapus.");
    await expect(deleteContentPost("p1")).rejects.toThrow(/sudah diterbitkan/);
  });
});

describe("generateCaption", () => {
  const req = { productKode: "D-01-OSK", theme: null, contentType: "reel" };

  it("calls the caption action with a default theme", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { caption: "Halo", hashtags: ["#deera"] } },
      error: null,
    });
    await expect(generateCaption(req as never)).resolves.toEqual({
      caption: "Halo",
      hashtags: ["#deera"],
    });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "caption",
        input: { productKode: "D-01-OSK", theme: "produk_highlight", contentType: "reel" },
      },
    });
  });

  it("names the other products of a group photo, and leaves the list out without any", async () => {
    ai.mockResolvedValue({ data: { data: { caption: "Halo", hashtags: [] } }, error: null });
    await generateCaption({ ...req, additionalProductKodes: ["D-02"] } as never);
    await generateCaption({ ...req, additionalProductKodes: [] } as never);
    const inputs = ai.mock.calls.slice(-2).map((call) => call[1].body.input);
    expect(inputs[0].additionalProductKodes).toEqual(["D-02"]);
    expect(inputs[1].additionalProductKodes).toBeUndefined();
    ai.mockReset();
  });

  it("shows the function's own error message", async () => {
    const context = new Response(JSON.stringify({ error: "Produk tidak ditemukan." }), {
      status: 400,
    });
    ai.mockResolvedValueOnce({ data: null, error: { context } });
    await expect(generateCaption(req as never)).rejects.toThrow("Produk tidak ditemukan.");
  });

  it("falls back to a plain message for network errors and bad output", async () => {
    ai.mockResolvedValueOnce({ data: null, error: new Error("fetch") });
    await expect(generateCaption(req as never)).rejects.toThrow(/Gagal membuat caption AI/);
    ai.mockResolvedValueOnce({
      data: { data: { caption: "" } },
      error: null,
    });
    await expect(generateCaption(req as never)).rejects.toThrow(/Gagal membuat caption AI/);
  });
});

describe("searchProducts", () => {
  it("searches with a cleaned term and parses photos", async () => {
    respond([{ kode: "D-01", image: null, detail: "bad", warna_images: null }]);
    const products = await searchProducts(" gam(is) ");
    expect(data).toHaveBeenCalledWith("contentProducts", { search: "gamis", limit: 30 });
    expect(products[0].detail).toBeNull();
  });

  it("shows the server's message on error", async () => {
    fail("rls");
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

  it("sends a trimmed draft to the server", async () => {
    await createContentPost(draft as never);
    expect(data).toHaveBeenCalledWith("createPost", {
      productKode: "D-01",
      imageUrls: ["a.jpg"],
      contentType: "feed_single",
      theme: "promo",
      caption: "Halo",
      hashtags: ["#deera"],
      extraNotes: " ",
      scheduledAt: null,
      videoUrl: null,
    });
  });

  it("sends the schedule when a time is given", async () => {
    await createContentPost({ ...draft, scheduledAt: "2027-01-04T09:00:00+07:00" } as never);
    expect(data.mock.calls[0][1]).toMatchObject({ scheduledAt: "2027-01-04T09:00:00+07:00" });
  });

  it("refuses an empty caption or no photo and shows server errors", async () => {
    await expect(createContentPost({ ...draft, caption: " " } as never)).rejects.toThrow(/Caption/);
    await expect(createContentPost({ ...draft, imageUrls: [] } as never)).rejects.toThrow(/foto/);
    expect(data).not.toHaveBeenCalled();
    fail("rls");
    await expect(createContentPost(draft as never)).rejects.toThrow("rls");
  });
});

describe("createPoster", () => {
  it("calls the poster action", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { url: "https://img/p.png" } },
      error: null,
    });
    const req = {
      photoUrl: "https://img/a.jpg",
      headline: [{ text: "Anggun", script: false }],
      colors: [],
    };
    const res = await createPoster(req);
    expect(ai).toHaveBeenCalledWith("studio-template", {
      body: { action: "poster", input: req },
    });
    expect(res.url).toBe("https://img/p.png");
  });
});

describe("suggestHeadline", () => {
  it("calls the headline action with a known theme", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { headline: [{ text: "Anggun", script: false }] } },
      error: null,
    });
    const res = await suggestHeadline({ productKode: "D-01", theme: "promo", extraNotes: " " });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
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
    ai.mockResolvedValueOnce({
      data: { data: { bottomCaption: "Pelan saja." } },
      error: null,
    });
    const res = await suggestBottomCaption({
      productKode: "D-01",
      theme: "promo",
      headlineText: " Anggun ",
    });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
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
    ai.mockResolvedValueOnce({
      data: { data: { bottomCaption: "" } },
      error: null,
    });
    await expect(suggestBottomCaption({ productKode: "D-01", theme: "promo" })).rejects.toThrow();
  });
});

describe("suggestVideoMotion", () => {
  it("asks for one motion prompt for the clips", async () => {
    ai.mockResolvedValueOnce({ data: { data: { motionPrompt: "Fabric sways." } }, error: null });
    const res = await suggestVideoMotion({
      productKode: "D-01",
      durationSeconds: 5,
      extraNotes: " ",
    });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "videoMotion",
        input: { productKode: "D-01", durationSeconds: 5, extraNotes: undefined },
      },
    });
    expect(res.motionPrompt).toBe("Fabric sways.");
  });

  it("tells people to write it themselves when the server doesn't know it yet", async () => {
    const context = new Response(JSON.stringify({ error: "Unknown action: videoMotion" }), {
      status: 400,
    });
    ai.mockResolvedValueOnce({ data: null, error: { context } });
    await expect(suggestVideoMotion({ productKode: "D-01", durationSeconds: 5 })).rejects.toThrow(
      "tulis sendiri dulu",
    );
  });
});

describe("suggestGroupStoryboard", () => {
  it("asks for scenes with every product together", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { scenes: [{ label: "A", sceneIdea: "a" }] } },
      error: null,
    });
    await suggestGroupStoryboard({
      productKodes: ["D-01", "D-02"],
      theme: "promo",
      extraNotes: "x",
      sceneCount: 2,
    });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
      body: {
        action: "groupStoryboard",
        input: { productKodes: ["D-01", "D-02"], theme: "promo", extraNotes: "x", sceneCount: 2 },
      },
    });
  });
});

describe("suggestStoryboard", () => {
  it("asks for one scene per photo", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { scenes: [{ label: "A", sceneIdea: "a" }] } },
      error: null,
    });
    const res = await suggestStoryboard({ productKode: "D-01", theme: "promo", sceneCount: 3 });
    expect(ai).toHaveBeenCalledWith("studio-ai-text", {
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
    respond([{ kode: "D-01", image: "a.jpg" }]);
    ai.mockResolvedValueOnce({ data: { data: { caption: "Satu", hashtags: [] } }, error: null })
      .mockResolvedValueOnce({ data: null, error: new Error("x") })
      .mockResolvedValue({ data: { data: { caption: "Lagi", hashtags: ["#d"] } }, error: null });
    const progress = [];
    const res = await generateCalendar({ month: "2027-02", postsPerWeek: 1 }, (p) =>
      progress.push(p as never),
    );
    expect(data).toHaveBeenCalledWith("calendarProducts", { limit: 30 });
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
    const posts = data.mock.calls.filter(([action]) => action === "createPost");
    expect(posts).toHaveLength(3);
    expect(posts[0][1]).toMatchObject({
      productKode: "D-01",
      imageUrls: ["a.jpg"],
      theme: "brand_awareness",
      caption: "Satu",
      scheduledAt: "2027-02-03T09:00:00+07:00",
    });
  });

  it("stops when no product has a photo", async () => {
    respond([]);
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
    ai.mockResolvedValueOnce({
      data: { data: { clipJobs: [job] } },
      error: null,
    });
    const req = { sourceImageUrls: ["https://a.jpg"], prompt: "jalan", durationPerClipSeconds: 5 };
    expect(await startVideo(req)).toEqual([job]);
    expect(ai).toHaveBeenCalledWith("studio-ai-video", {
      body: { action: "start", input: req },
    });

    const status = {
      videoStatus: "completed",
      videoUrl: "https://v.mp4",
      errorMessage: null,
      clipJobs: [job],
      mergeRequestId: null,
    };
    ai.mockResolvedValueOnce({ data: { data: status }, error: null });
    expect(await checkVideo({ clipJobs: [job as never], mergeRequestId: null })).toEqual(status);
  });

  it("saves the video url with a reel", async () => {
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
    expect(data.mock.calls[0][1].videoUrl).toBe("https://v.mp4");
  });
});

describe("Instagram", () => {
  it("reads the connection status", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { configured: false, accountMasked: null } },
      error: null,
    });
    expect(await fetchInstagramStatus()).toEqual({ configured: false, accountMasked: null });
    expect(ai).toHaveBeenCalledWith("studio-content-publish", {
      body: { action: "status", input: {} },
    });
  });

  it("publishes a post and checks a reel", async () => {
    ai.mockResolvedValueOnce({
      data: { data: { status: "processing", containerId: "c1" } },
      error: null,
    }).mockResolvedValueOnce({
      data: { data: { status: "published", mediaId: "m1" } },
      error: null,
    });
    expect((await publishToInstagram("p1")).containerId).toBe("c1");
    expect(ai).toHaveBeenCalledWith("studio-content-publish", {
      body: { action: "publish", input: { postId: "p1" } },
    });
    expect((await checkInstagramPublish({ postId: "p1", containerId: "c1" })).status).toBe(
      "published",
    );
    expect(ai).toHaveBeenLastCalledWith("studio-content-publish", {
      body: { action: "publishCheck", input: { postId: "p1", containerId: "c1" } },
    });
  });
});

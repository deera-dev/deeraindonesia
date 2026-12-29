import { describe, expect, it, vi } from "vitest";
import {
  captionWithHashtags,
  checkReel,
  connectionInfo,
  graphClient,
  instagramConfig,
  parseContainerId,
  parsePostId,
  planPublish,
  startPublish,
} from "./instagram.ts";

const POST = "11111111-1111-4111-8111-111111111111";
const base = {
  id: POST,
  status: "draft",
  content_type: "feed_single",
  caption: "Halo",
  hashtags: ["#deera", "#gamis"],
  image_urls: ["https://img/1.jpg", "https://img/2.jpg"],
  video_url: null,
};

describe("instagramConfig", () => {
  it("needs both the token and the account id", () => {
    const env = { INSTAGRAM_ACCESS_TOKEN: "t", INSTAGRAM_BUSINESS_ACCOUNT_ID: "1234567" };
    expect(instagramConfig((k) => env[k])).toEqual({
      accessToken: "t",
      accountId: "1234567",
      version: "v26.0",
    });
    expect(instagramConfig((k) => (k === "INSTAGRAM_ACCESS_TOKEN" ? "t" : undefined))).toBeNull();
  });

  it("never shows the token, only the last digits of the account", () => {
    expect(connectionInfo({ accessToken: "t", accountId: "1234567", version: "v1" })).toEqual({
      configured: true,
      accountMasked: "...4567",
    });
    expect(connectionInfo(null)).toEqual({ configured: false, accountMasked: null });
  });
});

describe("parsers", () => {
  it("checks ids", () => {
    expect(parsePostId({ postId: POST })).toBe(POST);
    expect(() => parsePostId({ postId: "x" })).toThrow("Konten tidak ditemukan.");
    expect(parseContainerId({ containerId: "1789" })).toBe("1789");
    expect(() => parseContainerId({ containerId: "abc" })).toThrow("Proses publish Reel");
  });
});

describe("planPublish", () => {
  it("adds hashtags under the caption", () => {
    expect(captionWithHashtags(" Halo ", ["#a", "#b"])).toBe("Halo\n\n#a #b");
    expect(captionWithHashtags(null, [])).toBe("");
  });

  it("picks the right kind of post", () => {
    expect(planPublish(base)).toEqual({
      kind: "single",
      imageUrl: "https://img/1.jpg",
      caption: "Halo\n\n#deera #gamis",
    });
    expect(planPublish({ ...base, content_type: "carousel" }).kind).toBe("carousel");
    expect(
      planPublish({ ...base, content_type: "reel", video_url: "https://v/1.mp4" }),
    ).toMatchObject({ kind: "reel", videoUrl: "https://v/1.mp4" });
  });

  it("refuses posts Instagram would reject", () => {
    expect(() => planPublish({ ...base, status: "published" })).toThrow("sudah diterbitkan");
    expect(() => planPublish({ ...base, content_type: "reel" })).toThrow("belum punya video");
    expect(() =>
      planPublish({ ...base, content_type: "carousel", image_urls: ["https://img/1.jpg"] }),
    ).toThrow("2 sampai 10 foto");
    expect(() => planPublish({ ...base, image_urls: [] })).toThrow("belum punya foto");
  });
});

function fakeGraph() {
  let n = 0;
  return {
    post: vi.fn(async () => ({ id: `id${++n}` })),
    get: vi.fn(async () => ({ status_code: "IN_PROGRESS" })),
  };
}

describe("startPublish", () => {
  it("publishes a single photo in two steps", async () => {
    const graph = fakeGraph();
    const res = await startPublish(graph, "acc", planPublish(base));
    expect(graph.post.mock.calls).toEqual([
      ["/acc/media", { image_url: "https://img/1.jpg", caption: "Halo\n\n#deera #gamis" }],
      ["/acc/media_publish", { creation_id: "id1" }],
    ]);
    expect(res).toEqual({ status: "published", mediaId: "id2" });
  });

  it("builds a carousel from its children", async () => {
    const graph = fakeGraph();
    await startPublish(graph, "acc", planPublish({ ...base, content_type: "carousel" }));
    expect(graph.post.mock.calls[2]).toEqual([
      "/acc/media",
      { media_type: "CAROUSEL", caption: "Halo\n\n#deera #gamis", children: "id1,id2" },
    ]);
    expect(graph.post.mock.calls[3]).toEqual(["/acc/media_publish", { creation_id: "id3" }]);
  });

  it("only creates the container for a reel", async () => {
    const graph = fakeGraph();
    const res = await startPublish(
      graph,
      "acc",
      planPublish({ ...base, content_type: "reel", video_url: "https://v/1.mp4" }),
    );
    expect(graph.post).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ status: "processing", containerId: "id1" });
  });
});

describe("checkReel", () => {
  it("waits, publishes when ready, and fails on an Instagram error", async () => {
    const graph = fakeGraph();
    expect(await checkReel(graph, "acc", "77")).toEqual({ status: "processing" });
    graph.get.mockResolvedValueOnce({ status_code: "FINISHED" });
    expect(await checkReel(graph, "acc", "77")).toEqual({ status: "published", mediaId: "id1" });
    expect(graph.post).toHaveBeenCalledWith("/acc/media_publish", { creation_id: "77" });
    graph.get.mockResolvedValueOnce({ status_code: "ERROR" });
    await expect(checkReel(graph, "acc", "77")).rejects.toThrow("gagal memproses video Reel");
  });
});

describe("graphClient", () => {
  const cfg = { accessToken: "secret", accountId: "acc", version: "v26.0" };

  it("sends the token in the body for POST and the query for GET", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "9" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status_code: "FINISHED" })));
    const graph = graphClient(cfg, fetchFn);
    expect(await graph.post("/acc/media", { image_url: "u" })).toEqual({ id: "9" });
    const [postUrl, postInit] = fetchFn.mock.calls[0];
    expect(postUrl).toBe("https://graph.facebook.com/v26.0/acc/media");
    expect(postUrl).not.toContain("secret");
    expect(String(postInit.body)).toContain("access_token=secret");
    expect(await graph.get("/9", { fields: "status_code" })).toEqual({ status_code: "FINISHED" });
    expect(fetchFn.mock.calls[1][0]).toContain("fields=status_code");
  });

  it("explains Instagram's refusal", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: { message: "Invalid image" } }), { status: 400 }),
      );
    await expect(graphClient(cfg, fetchFn).post("/acc/media", {})).rejects.toThrow(
      "Instagram menolak: Invalid image",
    );
  });
});

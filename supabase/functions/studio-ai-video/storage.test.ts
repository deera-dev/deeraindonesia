import { describe, expect, it, vi } from "vitest";
import { storeVideo, VIDEO_FOLDER, videoPublicId } from "./storage.ts";

const config = { cloudName: "deera", apiKey: "k", apiSecret: "s" };

describe("videoPublicId", () => {
  it("uses the merge request, else the first clip", () => {
    expect(videoPublicId({ mergeRequestId: "m-1", clipJobs: [{ requestId: "c1" }] })).toBe("m-1");
    expect(videoPublicId({ mergeRequestId: null, clipJobs: [{ requestId: "c/1" }] })).toBe("c1");
    expect(videoPublicId({ mergeRequestId: null, clipJobs: [] })).toBe("video");
  });
});

describe("storeVideo", () => {
  it("uploads the fal.ai video to Cloudinary and returns the new address", async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ secure_url: "https://res.cloudinary.com/deera/video/upload/v1/x.mp4" }),
        ),
    );
    const url = await storeVideo("https://fal.media/v.mp4", "m1", config, fetchFn, () => 1_000_000);
    expect(url).toBe("https://res.cloudinary.com/deera/video/upload/v1/x.mp4");
    const [endpoint, init] = fetchFn.mock.calls[0];
    expect(endpoint).toBe("https://api.cloudinary.com/v1_1/deera/video/upload");
    const form = init.body;
    expect(form.get("file")).toBe("https://fal.media/v.mp4");
    expect(form.get("folder")).toBe(VIDEO_FOLDER);
    expect(form.get("public_id")).toBe("m1");
    expect(form.get("timestamp")).toBe("1000");
    expect(form.get("signature")).toMatch(/^[0-9a-f]{40}$/);
  });

  it("keeps the fal.ai address when Cloudinary is missing or fails", async () => {
    expect(await storeVideo("https://fal.media/v.mp4", "m1", null)).toBe("https://fal.media/v.mp4");
    const failing = vi.fn(async () => new Response("no", { status: 500 }));
    expect(await storeVideo("https://fal.media/v.mp4", "m1", config, failing)).toBe(
      "https://fal.media/v.mp4",
    );
    const throwing = vi.fn(async () => {
      throw new Error("down");
    });
    expect(await storeVideo("https://fal.media/v.mp4", "m1", config, throwing)).toBe(
      "https://fal.media/v.mp4",
    );
  });
});

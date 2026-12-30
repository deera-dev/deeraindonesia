import { describe, expect, it, vi } from "vitest";
import {
  generationFolder,
  sha1Hex,
  signatureBase,
  storeGeneratedImage,
  thumbUrlFor,
} from "./storage.ts";

const config = { cloudName: "deera", apiKey: "key", apiSecret: "secret" };

describe("signatureBase", () => {
  it("sorts the params alphabetically and appends the secret", () => {
    expect(signatureBase({ timestamp: "1", folder: "f", public_id: "p" }, "s")).toBe(
      "folder=f&public_id=p&timestamp=1s",
    );
  });
});

describe("sha1Hex", () => {
  it("hashes like Cloudinary expects", async () => {
    expect(await sha1Hex("abc")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
  });
});

describe("thumbUrlFor", () => {
  it("adds a resize step to a Cloudinary address", () => {
    expect(thumbUrlFor("https://res.cloudinary.com/deera/image/upload/v1/deera/studio/a.png")).toBe(
      "https://res.cloudinary.com/deera/image/upload/c_limit,w_720,q_auto,f_jpg/v1/deera/studio/a.png",
    );
  });

  it("returns null for other addresses", () => {
    expect(thumbUrlFor("https://fal.media/a.png")).toBeNull();
  });
});

describe("storeGeneratedImage", () => {
  it("uploads the fal image to the set folder", async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ secure_url: "https://res.cloudinary.com/deera/image/upload/v1/x.png" }),
        ),
    );
    const stored = await storeGeneratedImage(
      "https://fal.media/a.png",
      "set-1",
      "gen-1",
      config,
      fetchFn as typeof fetch,
      () => 1000,
    );
    expect(stored).toEqual({
      imageUrl: "https://res.cloudinary.com/deera/image/upload/v1/x.png",
      thumbUrl: "https://res.cloudinary.com/deera/image/upload/c_limit,w_720,q_auto,f_jpg/v1/x.png",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.cloudinary.com/v1_1/deera/image/upload");
    const form = init.body as FormData;
    expect(form.get("file")).toBe("https://fal.media/a.png");
    expect(form.get("folder")).toBe(generationFolder("set-1"));
    expect(form.get("public_id")).toBe("gen-1");
    expect(form.get("timestamp")).toBe("1");
    expect(form.get("signature")).toBe(
      await sha1Hex(
        "folder=deera/studio/generations/set-1&overwrite=true&public_id=gen-1&timestamp=1secret",
      ),
    );
  });

  it("keeps the fal address when Cloudinary is not set up", async () => {
    expect(await storeGeneratedImage("https://fal.media/a.png", "s", "g", null)).toEqual({
      imageUrl: "https://fal.media/a.png",
      thumbUrl: null,
    });
  });

  it("keeps the fal address when the upload fails, and says why in the log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchFn = vi.fn(async () => new Response("bad", { status: 400 }));
    expect(
      await storeGeneratedImage(
        "https://fal.media/a.png",
        "s",
        "g",
        config,
        fetchFn as typeof fetch,
      ),
    ).toEqual({
      imageUrl: "https://fal.media/a.png",
      thumbUrl: null,
    });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("(400): bad"));
    log.mockRestore();
  });
});

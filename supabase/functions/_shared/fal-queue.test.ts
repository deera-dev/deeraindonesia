import { describe, expect, it, vi } from "vitest";
import { checkFalQueue, falQueueAppId, firstImageUrl, submitFalQueue } from "./fal-queue.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("falQueueAppId", () => {
  it("drops the sub-path of an endpoint", () => {
    expect(falQueueAppId("fal-ai/nano-banana-pro/edit")).toBe("fal-ai/nano-banana-pro");
    expect(falQueueAppId("fal-ai/flux")).toBe("fal-ai/flux");
  });
});

describe("submitFalQueue", () => {
  it("posts the input to the queue and returns the request id", async () => {
    const fetchFn = vi.fn(async () => json({ request_id: "req-1" }));
    const id = await submitFalQueue(
      "fal-ai/nano-banana-pro/edit",
      { prompt: "x" },
      "k",
      fetchFn as typeof fetch,
    );
    expect(id).toBe("req-1");
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://queue.fal.run/fal-ai/nano-banana-pro/edit");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Key k");
    expect(JSON.parse(init.body as string)).toEqual({ prompt: "x" });
  });

  it("refuses to run without a key", async () => {
    await expect(
      submitFalQueue("a/b", {}, undefined, vi.fn() as unknown as typeof fetch),
    ).rejects.toThrow("Kunci fal.ai belum diatur");
  });

  it("reports the reason fal.ai gives", async () => {
    const fetchFn = vi.fn(async () => json({ detail: "At most 14 image URLs are allowed" }, 422));
    await expect(submitFalQueue("a/b", {}, "k", fetchFn as typeof fetch)).rejects.toThrow(
      "fal.ai menolak permintaan (422): At most 14 image URLs are allowed",
    );
  });

  it("fails when no request id comes back", async () => {
    const fetchFn = vi.fn(async () => json({}));
    await expect(submitFalQueue("a/b", {}, "k", fetchFn as typeof fetch)).rejects.toThrow(
      "nomor antrian",
    );
  });
});

describe("checkFalQueue", () => {
  it("stays pending while queued", async () => {
    const fetchFn = vi.fn(async () => json({ status: "IN_QUEUE", queue_position: 3 }));
    const state = await checkFalQueue(
      "fal-ai/nano-banana-pro/edit",
      "req-1",
      "k",
      fetchFn as typeof fetch,
    );
    expect(state).toEqual({ state: "pending", queuePosition: 3 });
    expect(fetchFn.mock.calls[0][0]).toBe(
      "https://queue.fal.run/fal-ai/nano-banana-pro/requests/req-1/status",
    );
  });

  it("fetches the result once completed", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(json({ status: "COMPLETED" }))
      .mockResolvedValueOnce(json({ images: [{ url: "https://fal.media/a.png" }] }));
    const state = await checkFalQueue(
      "fal-ai/nano-banana-pro/edit",
      "req-1",
      "k",
      fetchFn as typeof fetch,
    );
    expect(state).toEqual({
      state: "completed",
      data: { images: [{ url: "https://fal.media/a.png" }] },
    });
    expect(fetchFn.mock.calls[1][0]).toBe(
      "https://queue.fal.run/fal-ai/nano-banana-pro/requests/req-1",
    );
  });

  it("marks the request failed when the result is an error", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(json({ status: "COMPLETED" }))
      .mockResolvedValueOnce(json({ detail: "content policy" }, 422));
    const state = await checkFalQueue("a/b/c", "r", "k", fetchFn as typeof fetch);
    expect(state).toEqual({
      state: "failed",
      error: "fal.ai gagal membuat gambar: content policy",
    });
  });

  it("treats a temporary server error as pending", async () => {
    const fetchFn = vi.fn(async () => json({}, 503));
    expect(await checkFalQueue("a/b", "r", "k", fetchFn as typeof fetch)).toEqual({
      state: "pending",
      unreachable: true,
    });
  });

  it("fails on an unknown request", async () => {
    const fetchFn = vi.fn(async () => json({ detail: "not found" }, 404));
    const state = await checkFalQueue("a/b", "r", "k", fetchFn as typeof fetch);
    expect(state.state).toBe("failed");
  });
});

describe("firstImageUrl", () => {
  it("reads the first image url", () => {
    expect(
      firstImageUrl({ images: [{ url: "https://x/1.png" }, { url: "https://x/2.png" }] }),
    ).toBe("https://x/1.png");
  });

  it("returns null when there is no image", () => {
    expect(firstImageUrl({ images: [] })).toBeNull();
    expect(firstImageUrl(null)).toBeNull();
    expect(firstImageUrl({ images: [{ url: "" }] })).toBeNull();
  });
});

import { describe, expect, it, vi } from "vitest";
import { falText } from "./fal.ts";

const response = (body: unknown, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

describe("falText", () => {
  it("refuses to run without a key", async () => {
    const fetchFn = vi.fn();
    await expect(falText({ prompt: "x" }, undefined, fetchFn)).rejects.toThrow(/belum diatur/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("posts to the text router and returns output and cost", async () => {
    const fetchFn = vi.fn(async () => response({ output: "halo", usage: { cost: 0.002 } }));
    const res = await falText(
      { prompt: "p", systemPrompt: "s", temperature: 1, maxTokens: 600 },
      "k",
      fetchFn as unknown as typeof fetch,
    );
    expect(res).toEqual({ output: "halo", costUsd: 0.002, model: "anthropic/claude-sonnet-4.5" });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://fal.run/openrouter/router");
    expect(init.headers).toMatchObject({ Authorization: "Key k" });
    expect(JSON.parse(init.body as string)).toEqual({
      prompt: "p",
      system_prompt: "s",
      model: "anthropic/claude-sonnet-4.5",
      temperature: 1,
      max_tokens: 600,
    });
  });

  it("reports http errors, model errors and missing output", async () => {
    const run = (body: unknown, ok = true) =>
      falText({ prompt: "p" }, "k", vi.fn(async () => response(body, ok, ok ? 200 : 502)) as never);
    await expect(run({ detail: "down" }, false)).rejects.toThrow(/502/);
    await expect(run({ error: "quota" })).rejects.toThrow(/quota/);
    await expect(run({})).rejects.toThrow(/tidak mengembalikan teks/);
  });

  it("returns a null cost when usage is missing", async () => {
    const res = await falText(
      { prompt: "p" },
      "k",
      vi.fn(async () => response({ output: "x" })) as never,
    );
    expect(res.costUsd).toBeNull();
  });
});

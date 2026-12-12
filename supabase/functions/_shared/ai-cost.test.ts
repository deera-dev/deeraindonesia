import { describe, expect, it, vi } from "vitest";
import { logAiCost, usdToRp } from "./ai-cost.ts";

function fakeClient(insertError: { message: string } | null = null) {
  const insert = vi.fn(async () => ({ error: insertError }));
  return { client: { from: vi.fn(() => ({ insert })) }, insert };
}

describe("usdToRp", () => {
  it("converts usd with the shared rate", () => {
    expect(usdToRp(1)).toBe(17900);
    expect(usdToRp(0.15)).toBe(2685);
  });
});

describe("logAiCost", () => {
  it("skips entries without a cost", async () => {
    const { client, insert } = fakeClient();
    expect(await logAiCost(client, { feature: "x", costUsd: null })).toBe(false);
    expect(await logAiCost(client, { feature: "x", costUsd: Number.NaN })).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes one row into ai_cost_log", async () => {
    const { client, insert } = fakeClient();
    expect(
      await logAiCost(client, { feature: "text_gen_caption", costUsd: 0.01, note: "D-01" }),
    ).toBe(true);
    expect(client.from).toHaveBeenCalledWith("ai_cost_log");
    expect(insert).toHaveBeenCalledWith({
      feature: "text_gen_caption",
      model: null,
      cost_usd: 0.01,
      ref_type: null,
      ref_id: null,
      note: "D-01",
    });
  });

  it("reports failures without throwing", async () => {
    expect(
      await logAiCost(fakeClient({ message: "rls" }).client, { feature: "x", costUsd: 1 }),
    ).toBe(false);
    const throwing = { from: () => ({ insert: () => Promise.reject(new Error("net")) }) };
    expect(await logAiCost(throwing, { feature: "x", costUsd: 1 })).toBe(false);
  });
});

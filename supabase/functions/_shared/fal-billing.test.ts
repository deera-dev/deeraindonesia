import { describe, expect, it, vi } from "vitest";
import { fetchFalBalance, fetchFalCost, jakartaMonthStart } from "./fal-billing.ts";

const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
});
const asFetch = (fn: unknown) => fn as typeof fetch;
const range = { start: "2026-12-01T00:00:00+07:00", end: "2026-12-12T10:00:00.000Z" };

describe("fetchFalBalance", () => {
  it("refuses to run without a key", async () => {
    const fetchFn = vi.fn();
    await expect(fetchFalBalance(undefined, asFetch(fetchFn))).rejects.toThrow(/belum dipasang/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("reads the credit balance", async () => {
    const fetchFn = vi.fn(async () =>
      response({ username: "deera", credits: { current_balance: 12.4, currency: "USD" } }),
    );
    await expect(fetchFalBalance("k", asFetch(fetchFn))).resolves.toEqual({
      balanceUsd: 12.4,
      currency: "USD",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.fal.ai/v1/account/billing?expand=credits");
    expect(init.headers).toEqual({ Authorization: "Key k" });
  });

  it("explains a rejected key, a server error and a missing balance", async () => {
    await expect(
      fetchFalBalance(
        "k",
        asFetch(async () => response({}, 403)),
      ),
    ).rejects.toThrow(/BILLING atau READONLY/);
    await expect(
      fetchFalBalance(
        "k",
        asFetch(async () => response({}, 500)),
      ),
    ).rejects.toThrow(/tidak bisa dihubungi \(500\)/);
    await expect(
      fetchFalBalance(
        "k",
        asFetch(async () => response({})),
      ),
    ).rejects.toThrow(/tidak mengirim sisa kredit/);
  });
});

describe("fetchFalCost", () => {
  it("sums cost_total across pages", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        response({
          billing_events: [{ cost_total: 0.15 }, { cost_total: 0.3 }, { cost_total: null }],
          has_more: true,
          next_cursor: "c2",
        }),
      )
      .mockResolvedValueOnce(
        response({ billing_events: [{ cost_total: 0.05 }], has_more: false, next_cursor: null }),
      );
    const total = await fetchFalCost("k", range, asFetch(fetchFn));
    expect(total).toBeCloseTo(0.5);
    const first = new URL(fetchFn.mock.calls[0][0] as string);
    expect(first.pathname).toBe("/v1/models/billing-events");
    expect(first.searchParams.get("start")).toBe(range.start);
    expect(first.searchParams.get("limit")).toBe("1000");
    expect(first.searchParams.has("cursor")).toBe(false);
    expect(new URL(fetchFn.mock.calls[1][0] as string).searchParams.get("cursor")).toBe("c2");
  });

  it("stops after too many pages", async () => {
    const fetchFn = vi.fn(async () =>
      response({ billing_events: [], has_more: true, next_cursor: "again" }),
    );
    await expect(fetchFalCost("k", range, asFetch(fetchFn))).rejects.toThrow(/terlalu banyak/);
    expect(fetchFn).toHaveBeenCalledTimes(20);
  });
});

describe("jakartaMonthStart", () => {
  it("uses the month in Jakarta time", () => {
    expect(jakartaMonthStart(new Date("2026-12-12T03:00:00Z"))).toBe("2026-12-01T00:00:00+07:00");
    expect(jakartaMonthStart(new Date("2026-11-30T18:00:00Z"))).toBe("2026-12-01T00:00:00+07:00");
  });
});

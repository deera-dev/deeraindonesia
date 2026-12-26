import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "./edgeFunction";

beforeEach(() => vi.clearAllMocks());

describe("invokeAction", () => {
  it("sends action and input, and returns data.data", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: { data: [1, 2] }, error: null });
    const res = await invokeAction("finance-kasbon", "list", { a: 1 }, "Gagal.");
    expect(supabase.functions.invoke).toHaveBeenCalledWith("finance-kasbon", {
      body: { action: "list", input: { a: 1 } },
    });
    expect(res).toEqual([1, 2]);
  });

  it("throws the function's own error message", async () => {
    const context = new Response(JSON.stringify({ error: "Kasbon tidak ditemukan." }), {
      status: 400,
    });
    vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: null, error: { context } });
    await expect(invokeAction("f", "pay", {}, "Gagal.")).rejects.toThrow("Kasbon tidak ditemukan.");
  });

  it("falls back when the error has no readable body", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: null,
      error: new Error("network"),
    });
    await expect(invokeAction("f", "pay", {}, "Gagal.")).rejects.toThrow("Gagal.");
  });

  it("falls back when the error body is not JSON", async () => {
    const context = new Response("oops", { status: 500 });
    vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: null, error: { context } });
    await expect(invokeAction("f", "pay", {}, "Gagal.")).rejects.toThrow("Gagal.");
  });
});

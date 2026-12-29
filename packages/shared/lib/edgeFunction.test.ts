import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("./supabase", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

import { invokeEdgeFunction } from "./edgeFunction";
import { supabase } from "./supabase";

beforeEach(() => vi.clearAllMocks());

describe("invokeEdgeFunction", () => {
  it("mengirim body {action, input} ke function yang benar", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { ok: true } },
      error: null,
    });
    await invokeEdgeFunction("produk-crud", "save", { kode: "D-01" });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("produk-crud", {
      body: { action: "save", input: { kode: "D-01" } },
    });
  });

  it("mengembalikan isi `data` dari respons", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: [1, 2] },
      error: null,
    });
    await expect(invokeEdgeFunction("x", "list")).resolves.toEqual([1, 2]);
  });

  it("memvalidasi respons dengan skema Zod kalau diberikan", async () => {
    const schema = z.array(z.object({ kode: z.string() }));
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: [{ kode: "D-01" }] },
      error: null,
    });
    await expect(invokeEdgeFunction("x", "list", undefined, schema)).resolves.toEqual([
      { kode: "D-01" },
    ]);
  });

  it("gagal kalau respons tidak cocok dengan skema", async () => {
    const schema = z.array(z.object({ kode: z.string() }));
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: [{ kode: 1 }] },
      error: null,
    });
    await expect(invokeEdgeFunction("x", "list", undefined, schema)).rejects.toThrow();
  });

  it("melempar pesan `error` dari body respons 200", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { error: "Kode sudah dipakai" },
      error: null,
    });
    await expect(invokeEdgeFunction("x", "save")).rejects.toThrow("Kode sudah dipakai");
  });

  it("memakai pesan asli dari function saat status bukan 2xx", async () => {
    const context = new Response(JSON.stringify({ error: "Stok tidak cukup" }), { status: 400 });
    const httpError = Object.assign(new Error("Edge Function returned a non-2xx status code"), {
      context,
    });
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: httpError });
    await expect(invokeEdgeFunction("x", "save")).rejects.toThrow("Stok tidak cukup");
  });

  it("melempar error aslinya kalau pesan tidak bisa dibaca", async () => {
    const netError = new Error("Failed to send a request to the Edge Function");
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({ data: null, error: netError });
    await expect(invokeEdgeFunction("x", "save")).rejects.toBe(netError);
  });
});

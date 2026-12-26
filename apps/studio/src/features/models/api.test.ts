import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { createModel, deleteModel, fetchModels, updateModel } from "./api";

const invoke = supabase.functions.invoke;
const row = {
  id: "m1",
  name: "Model A",
  thumbnail_url: null,
  is_active: true,
  created_at: "2026-01-01",
};

function respond(data) {
  vi.mocked(invoke).mockResolvedValueOnce({ data: { data }, error: null });
}

function fail(message) {
  const context = new Response(JSON.stringify({ error: message }), { status: 400 });
  vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: { context } });
}

function expectCall(action, input) {
  expect(invoke).toHaveBeenCalledWith("studio-models-crud", { body: { action, input } });
}

beforeEach(() => vi.clearAllMocks());

describe("fetchModels", () => {
  it("lists all models by default", async () => {
    respond([row]);
    expect(await fetchModels()).toEqual([row]);
    expectCall("list", { onlyActive: false });
  });

  it("asks only for active models", async () => {
    respond([]);
    expect(await fetchModels(true)).toEqual([]);
    expectCall("list", { onlyActive: true });
  });

  it("turns a technical server error into plain advice", async () => {
    fail("JWT expired");
    await expect(fetchModels()).rejects.toThrow(
      "Akun ini tidak punya izin. Coba keluar lalu masuk lagi.",
    );
  });

  it("rejects a malformed response", async () => {
    respond([{ id: "m1" }]);
    await expect(fetchModels()).rejects.toThrow("Gagal memuat daftar model");
  });
});

describe("createModel", () => {
  it("creates and returns the new row", async () => {
    respond(row);
    expect(await createModel({ name: "Model A", thumbnail_url: null })).toEqual(row);
    expectCall("create", { name: "Model A", thumbnail_url: null });
  });

  it("throws on error", async () => {
    fail("duplicate key");
    await expect(createModel({ name: "x", thumbnail_url: null })).rejects.toThrow(
      "Data yang sama sudah ada.",
    );
  });
});

describe("updateModel", () => {
  it("sends id and patch", async () => {
    respond({ ...row, is_active: false });
    const res = await updateModel({ id: "m1", patch: { is_active: false } });
    expect(res.is_active).toBe(false);
    expectCall("update", { id: "m1", patch: { is_active: false } });
  });

  it("falls back to a friendly message", async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: new Error("network") });
    await expect(updateModel({ id: "m1", patch: {} })).rejects.toThrow("Gagal memperbarui model.");
  });
});

describe("deleteModel", () => {
  it("removes by id", async () => {
    respond({ ok: true });
    await deleteModel("m1");
    expectCall("remove", { id: "m1" });
  });

  it("throws on error", async () => {
    fail("fail");
    await expect(deleteModel("m1")).rejects.toThrow("fail");
  });
});

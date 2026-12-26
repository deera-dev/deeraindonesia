import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { createPose, deletePose, fetchPoses, setBackView, updatePose } from "./api";

const invoke = supabase.functions.invoke;
const row = {
  id: "p1",
  model_id: "m1",
  name: "Berdiri",
  reference_image_url: "http://x/y.jpg",
  description: null,
  source: "new_shoot",
  is_active: true,
  is_back_view: false,
  created_at: "2026-01-01",
};
const createInput = {
  model_id: "m1",
  name: "Berdiri",
  description: null,
  source: "new_shoot",
  reference_image_url: "http://x/y.jpg",
};

function respond(data) {
  vi.mocked(invoke).mockResolvedValueOnce({ data: { data }, error: null });
}

function fail(message) {
  const context = new Response(JSON.stringify({ error: message }), { status: 400 });
  vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: { context } });
}

function expectCall(action, input) {
  expect(invoke).toHaveBeenCalledWith("studio-poses-crud", { body: { action, input } });
}

beforeEach(() => vi.clearAllMocks());

describe("fetchPoses", () => {
  it("lists the poses of one model", async () => {
    respond([row]);
    expect(await fetchPoses("m1")).toEqual([row]);
    expectCall("list", { model_id: "m1" });
  });

  it("shows the server's message on error", async () => {
    fail("fail");
    await expect(fetchPoses("m1")).rejects.toThrow("fail");
  });

  it("rejects a malformed response", async () => {
    respond([{ id: "p1" }]);
    await expect(fetchPoses("m1")).rejects.toThrow("Gagal memuat daftar pose");
  });
});

describe("createPose", () => {
  it("creates and returns the new row", async () => {
    respond(row);
    expect(await createPose(createInput as never)).toEqual(row);
    expectCall("create", createInput);
  });

  it("throws on error", async () => {
    fail("dup");
    await expect(createPose(createInput as never)).rejects.toThrow("dup");
  });
});

describe("updatePose", () => {
  it("sends id and patch", async () => {
    respond({ ...row, name: "Duduk" });
    const res = await updatePose({ id: "p1", patch: { name: "Duduk" } });
    expect(res.name).toBe("Duduk");
    expectCall("update", { id: "p1", patch: { name: "Duduk" } });
  });

  it("falls back to a friendly message", async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: new Error("network") });
    await expect(updatePose({ id: "p1", patch: {} })).rejects.toThrow("Gagal memperbarui pose.");
  });
});

describe("deletePose", () => {
  it("removes by id", async () => {
    respond({ ok: true });
    await deletePose("p1");
    expectCall("remove", { id: "p1" });
  });

  it("throws on error", async () => {
    fail("fail");
    await expect(deletePose("p1")).rejects.toThrow("fail");
  });
});

describe("setBackView", () => {
  it("leaves the clear-then-set rule to the server", async () => {
    respond({ ...row, is_back_view: true });
    const res = await setBackView({ id: "p1", model_id: "m1", value: true });
    expect(res.is_back_view).toBe(true);
    expect(invoke).toHaveBeenCalledTimes(1);
    expectCall("setBackView", { id: "p1", model_id: "m1", value: true });
  });

  it("throws on error", async () => {
    fail("unique violation");
    await expect(setBackView({ id: "p1", model_id: "m1", value: false })).rejects.toThrow(
      "unique violation",
    );
  });
});

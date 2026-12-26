import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: vi.fn(),
  friendlyMediaErrorMessage: () => "Upload gagal.",
}));

import { supabase } from "@deera/shared/lib/supabase";
import {
  createAccessoryPreset,
  createBackgroundPreset,
  deleteAccessoryPreset,
  deleteBackgroundPreset,
  fetchAccessoryPresets,
  fetchBackgroundPresets,
  updateAccessoryPreset,
  updateBackgroundPreset,
} from "./api";

const invoke = supabase.functions.invoke;
const background = {
  id: "b1",
  name: "Taman",
  prompt_fragment: "garden",
  reference_image_url: null,
  mood_tags: [],
  warna_affinity: [],
  cocok_untuk_kategori: [],
  last_used_at: null,
  use_count: 0,
  is_active: true,
  created_at: "2026-01-01",
};
const backgroundInput = {
  name: "Taman",
  prompt_fragment: "garden",
  reference_image_url: null,
  mood_tags: [],
  warna_affinity: [],
  cocok_untuk_kategori: [],
};
const accessory = {
  id: "a1",
  category: "tas",
  name: "Tote",
  prompt_fragment: "tote bag",
  reference_image_url: null,
  is_active: true,
  created_at: "2026-01-01",
};
const accessoryInput = {
  category: "tas",
  name: "Tote",
  prompt_fragment: "tote bag",
  reference_image_url: null,
};

function respond(data) {
  vi.mocked(invoke).mockResolvedValueOnce({ data: { data }, error: null });
}

function fail(message) {
  const context = new Response(JSON.stringify({ error: message }), { status: 400 });
  vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: { context } });
}

function expectCall(action, input) {
  expect(invoke).toHaveBeenCalledWith("studio-presets-crud", { body: { action, input } });
}

beforeEach(() => vi.clearAllMocks());

describe("background presets", () => {
  it("lists them", async () => {
    respond([background]);
    expect(await fetchBackgroundPresets()).toEqual([background]);
    expectCall("listBackground", {});
  });

  it("rejects a malformed list", async () => {
    respond([{ id: "b1" }]);
    await expect(fetchBackgroundPresets()).rejects.toThrow("Gagal memuat preset background");
  });

  it("creates one", async () => {
    respond(background);
    expect(await createBackgroundPreset(backgroundInput)).toEqual(background);
    expectCall("createBackground", backgroundInput);
  });

  it("updates one", async () => {
    respond({ ...background, is_active: false });
    const res = await updateBackgroundPreset({ id: "b1", patch: { is_active: false } });
    expect(res.is_active).toBe(false);
    expectCall("updateBackground", { id: "b1", patch: { is_active: false } });
  });

  it("deletes one", async () => {
    respond({ ok: true });
    await deleteBackgroundPreset("b1");
    expectCall("removeBackground", { id: "b1" });
  });

  it("shows the server's message on error", async () => {
    fail("fail");
    await expect(deleteBackgroundPreset("b1")).rejects.toThrow("fail");
  });
});

describe("accessory presets", () => {
  it("lists them", async () => {
    respond([accessory]);
    expect(await fetchAccessoryPresets()).toEqual([accessory]);
    expectCall("listAccessory", {});
  });

  it("creates one", async () => {
    respond(accessory);
    expect(await createAccessoryPreset(accessoryInput as never)).toEqual(accessory);
    expectCall("createAccessory", accessoryInput);
  });

  it("updates one", async () => {
    respond({ ...accessory, name: "Clutch" });
    const res = await updateAccessoryPreset({ id: "a1", patch: { name: "Clutch" } });
    expect(res.name).toBe("Clutch");
    expectCall("updateAccessory", { id: "a1", patch: { name: "Clutch" } });
  });

  it("deletes one", async () => {
    respond({ ok: true });
    await deleteAccessoryPreset("a1");
    expectCall("removeAccessory", { id: "a1" });
  });

  it("falls back to a friendly message", async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ data: null, error: new Error("network") });
    await expect(createAccessoryPreset(accessoryInput as never)).rejects.toThrow(
      "Gagal menambah preset aksesoris.",
    );
  });
});

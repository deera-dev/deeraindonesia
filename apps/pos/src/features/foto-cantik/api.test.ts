import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchKolasePilihanByKode, fetchProductPhotos } from "./api";

const invoke = supabase.functions.invoke;

beforeEach(() => vi.clearAllMocks());

describe("fetchProductPhotos / fetchKolasePilihanByKode", () => {
  it("skip the server for an empty list", async () => {
    expect(await fetchProductPhotos([])).toEqual([]);
    expect(await fetchKolasePilihanByKode([])).toEqual({});
    expect(invoke).not.toHaveBeenCalled();
  });

  it("ask pos-foto for the codes", async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ data: { data: [{ kode: "D-01" }] }, error: null });
    vi.mocked(invoke).mockResolvedValueOnce({ data: { data: { "D-01": "a.jpg" } }, error: null });
    expect(await fetchProductPhotos(["D-01"])).toEqual([{ kode: "D-01" }]);
    expect(await fetchKolasePilihanByKode(["D-01"])).toEqual({ "D-01": "a.jpg" });
    expect(vi.mocked(invoke).mock.calls.map((c) => (c as any)[1].body)).toEqual([
      { action: "product-photos", input: { kodes: ["D-01"] } },
      { action: "kolase", input: { kodes: ["D-01"] } },
    ]);
  });

  it("pass the server error on", async () => {
    vi.mocked(invoke).mockResolvedValue({ data: null, error: new Error("boom") });
    await expect(fetchKolasePilihanByKode(["D-01"])).rejects.toThrow("boom");
  });
});

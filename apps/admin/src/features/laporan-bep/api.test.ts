import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchBepSources, saveBiayaPasar } from "./api";

beforeEach(() => vi.mocked(invokeEdgeFunction).mockReset());

describe("fetchBepSources", () => {
  it("ambil sumber data BEP dari admin-laporan", async () => {
    const sources = { biayaRows: [], salesRows: [], hppTotals: [100, 0], utangRows: [] };
    vi.mocked(invokeEdgeFunction).mockResolvedValue(sources);
    expect(await fetchBepSources()).toEqual(sources);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "bep-sources");
  });

  it("lempar error kalau server gagal", async () => {
    vi.mocked(invokeEdgeFunction).mockRejectedValueOnce(new Error("boom"));
    await expect(fetchBepSources()).rejects.toThrow("boom");
  });
});

describe("saveBiayaPasar", () => {
  const payload = (lokasi) => ({
    lokasi,
    transport_per_trip: 1,
    sewa_lapak_per_tahun: 2,
    updated_at: "x",
  });

  it("kirim semua lokasi sekaligus", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue({ ok: true });
    await saveBiayaPasar([payload("cideng"), payload("tegalgubug")]);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "bep-save-biaya", {
      payloads: [payload("cideng"), payload("tegalgubug")],
    });
  });

  it("lempar error kalau gagal simpan", async () => {
    vi.mocked(invokeEdgeFunction).mockRejectedValueOnce(new Error("gagal"));
    await expect(saveBiayaPasar([payload("cideng")])).rejects.toThrow("gagal");
  });
});

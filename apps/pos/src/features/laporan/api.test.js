import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const { fetchBepSources, upsertBiayaPasar, fetchPasarHistorySales } = await import("./api");

beforeEach(() => resetSupabaseMock(supabaseMock));

describe("fetchBepSources", () => {
  it("mengambil 5 sumber data BEP", async () => {
    const b = makeBuilder({ data: [], error: null });
    supabaseMock.from.mockReturnValue(b);
    const res = await fetchBepSources();
    expect(res).toHaveLength(5);
    expect(supabaseMock.from.mock.calls.map((c) => c[0])).toEqual([
      "lokasi_pasar_biaya",
      "sales",
      "hpp_template",
      "bahan_pembelian",
      "bahan_pinjam",
    ]);
    expect(b.eq).toHaveBeenCalledWith("arah_pinjam", "masuk");
  });
});

describe("upsertBiayaPasar", () => {
  const payload = {
    lokasi: "cideng",
    transport_per_trip: 1,
    sewa_lapak_per_tahun: 2,
    updated_at: "2026-12-24T00:00:00.000Z",
  };

  it("upsert per lokasi", async () => {
    const b = makeBuilder({ data: null, error: null });
    supabaseMock.from.mockReturnValueOnce(b);
    await upsertBiayaPasar(payload);
    expect(supabaseMock.from).toHaveBeenCalledWith("lokasi_pasar_biaya");
    expect(b.upsert).toHaveBeenCalledWith(payload, { onConflict: "lokasi" });
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("gagal") }));
    await expect(upsertBiayaPasar(payload)).rejects.toThrow("gagal");
  });
});

describe("fetchPasarHistorySales", () => {
  it("transaksi pasar di rentang tanggal, terbaru dulu", async () => {
    const b = makeBuilder({ data: [{ id: "s1" }], error: null });
    supabaseMock.from.mockReturnValueOnce(b);
    expect(await fetchPasarHistorySales("2026-12-01", "2026-12-24")).toEqual([{ id: "s1" }]);
    expect(b.in).toHaveBeenCalledWith("location", ["cideng", "tegalgubug"]);
    expect(b.gte).toHaveBeenCalledWith("date", "2026-12-01");
    expect(b.lt).toHaveBeenCalledWith("date", "2026-12-24");
    expect(b.order).toHaveBeenCalledWith("date", { ascending: false });
  });
});

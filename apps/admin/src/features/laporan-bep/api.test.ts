import { beforeEach, describe, expect, it, vi } from "vitest";

const results = {};
const upsert = vi.fn();

function chain(table) {
  const c = {
    select: () => c,
    order: () => c,
    eq: () => c,
    upsert: (...args) => upsert(table, ...args),
    then: (resolve) => resolve(results[table] ?? { data: [], error: null }),
  };
  return c;
}

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { from: vi.fn((table) => chain(table)) },
}));

import { fetchBepSources, saveBiayaPasar } from "./api";

beforeEach(() => {
  for (const k of Object.keys(results)) delete results[k];
  upsert.mockReset();
});

describe("fetchBepSources", () => {
  it("gabungkan utang pembelian dan pinjam, ambil total_hpp", async () => {
    (results as any).lokasi_pasar_biaya = {
      data: [{ lokasi: "cideng", transport_per_trip: 1 }],
      error: null,
    };
    (results as any).sales = { data: [{ date: "2026-01-01", location: "cideng" }], error: null };
    (results as any).hpp_template = {
      data: [{ total_hpp: 100 }, { total_hpp: null }],
      error: null,
    };
    (results as any).bahan_pembelian = { data: [{ total_harga: 5 }], error: null };
    (results as any).bahan_pinjam = { data: [{ total_harga: 7 }], error: null };
    const out = await fetchBepSources();
    expect(out.biayaRows).toHaveLength(1);
    expect(out.salesRows).toHaveLength(1);
    expect(out.hppTotals).toEqual([100, 0]);
    expect(out.utangRows).toEqual([{ total_harga: 5 }, { total_harga: 7 }]);
  });

  it("lempar error kalau penjualan gagal dimuat", async () => {
    (results as any).sales = { data: null, error: new Error("boom") };
    await expect(fetchBepSources()).rejects.toThrow("boom");
  });

  it("tetap jalan kalau utang bahan gagal dimuat", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    (results as any).bahan_pinjam = { data: null, error: new Error("pinjam") };
    const out = await fetchBepSources();
    expect(out.utangRows).toEqual([]);
    spy.mockRestore();
  });
});

describe("saveBiayaPasar", () => {
  const payload = (lokasi) => ({
    lokasi,
    transport_per_trip: 1,
    sewa_lapak_per_tahun: 2,
    updated_at: "x",
  });

  it("upsert tiap lokasi dengan onConflict lokasi", async () => {
    upsert.mockResolvedValue({ error: null });
    await saveBiayaPasar([payload("cideng"), payload("tegalgubug")]);
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(upsert).toHaveBeenCalledWith("lokasi_pasar_biaya", payload("cideng"), {
      onConflict: "lokasi",
    });
  });

  it("berhenti dan lempar error kalau satu lokasi gagal", async () => {
    upsert.mockResolvedValueOnce({ error: new Error("gagal") });
    await expect(saveBiayaPasar([payload("cideng"), payload("tegalgubug")])).rejects.toThrow(
      "gagal",
    );
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});

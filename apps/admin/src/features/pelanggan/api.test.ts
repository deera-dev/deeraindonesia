import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const {
  fetchPelangganList,
  fetchSalesByPelanggan,
  searchPelanggan,
  fetchPelangganPins,
  fetchPelangganNeedingGeocode,
  fetchPelangganNamaNeedingGeocode,
  setPelangganLocation,
} = await import("./api");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
});

describe("fetchPelangganList", () => {
  it("mengembalikan data pelanggan terurut nama", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: [{ id: "p1" }], error: null }));
    const result = await fetchPelangganList();
    expect(supabaseMock.from).toHaveBeenCalledWith("pelanggan");
    expect(result).toEqual([{ id: "p1" }]);
  });

  it("mengambil semua pelanggan walau lebih dari 1000", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ id: `p${i}` }));
    supabaseMock.from
      .mockReturnValueOnce(makeBuilder({ data: page, error: null }))
      .mockReturnValueOnce(makeBuilder({ data: [{ id: "p1000" }], error: null }));
    expect(await fetchPelangganList()).toHaveLength(1001);
  });
});

describe("fetchSalesByPelanggan (existing, tidak diubah)", () => {
  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("boom") }));
    await expect(fetchSalesByPelanggan("p1")).rejects.toThrow("boom");
  });
});

describe("searchPelanggan", () => {
  it("mengembalikan [] tanpa memanggil Supabase saat query kosong/whitespace", async () => {
    expect(await searchPelanggan("")).toEqual([]);
    expect(await searchPelanggan("   ")).toEqual([]);
    expect(supabaseMock.from).not.toHaveBeenCalled();
  });

  it("query ke tabel pelanggan dgn ilike nama/no_hp, order nama, limit 8", async () => {
    const builder = makeBuilder({ data: [{ id: "p1", nama: "Budi" }], error: null });
    supabaseMock.from.mockReturnValueOnce(builder);

    const result = await searchPelanggan("Budi");

    expect(supabaseMock.from).toHaveBeenCalledWith("pelanggan");
    expect(builder.or).toHaveBeenCalledWith("nama.ilike.%Budi%,no_hp.ilike.%Budi%");
    expect(builder.order).toHaveBeenCalledWith("nama");
    expect(builder.limit).toHaveBeenCalledWith(8);
    expect(result).toEqual([{ id: "p1", nama: "Budi" }]);
  });

  it("fallback ke [] saat data null", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: null }));
    expect(await searchPelanggan("x")).toEqual([]);
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("gagal") }));
    await expect(searchPelanggan("x")).rejects.toThrow("gagal");
  });
});

describe("fetchPelangganPins", () => {
  it("query pelanggan dengan lat & lng not null, select termasuk geocode_source", async () => {
    const builder = makeBuilder({ data: [{ id: "p1", lat: -7.1, lng: 112.7 }], error: null });
    supabaseMock.from.mockReturnValueOnce(builder);

    const result = await fetchPelangganPins();

    expect(supabaseMock.from).toHaveBeenCalledWith("pelanggan");
    expect(builder.select).toHaveBeenCalledWith(expect.stringContaining("geocode_source"));
    expect(builder.not).toHaveBeenCalledWith("lat", "is", null);
    expect(builder.not).toHaveBeenCalledWith("lng", "is", null);
    expect(result).toEqual([{ id: "p1", lat: -7.1, lng: 112.7 }]);
  });

  it("pin dgn geocode_source approx-daerah ikut ke-passthrough apa adanya (penandaan APPROKSIMASI)", async () => {
    const builder = makeBuilder({
      data: [{ id: "p2", lat: -7.4, lng: 112.6, geocode_source: "approx-daerah" }],
      error: null,
    });
    supabaseMock.from.mockReturnValueOnce(builder);

    const result = await fetchPelangganPins();
    expect(result[0].geocode_source).toBe("approx-daerah");
  });

  it("fallback ke [] saat data null", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: null }));
    expect(await fetchPelangganPins()).toEqual([]);
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("gagal") }));
    await expect(fetchPelangganPins()).rejects.toThrow("gagal");
  });
});

describe("fetchPelangganNeedingGeocode", () => {
  it("query pelanggan dengan lat null & alamat terisi", async () => {
    const builder = makeBuilder({ data: [{ id: "p1", alamat: "Jl. Mawar" }], error: null });
    supabaseMock.from.mockReturnValueOnce(builder);

    const result = await fetchPelangganNeedingGeocode();

    expect(supabaseMock.from).toHaveBeenCalledWith("pelanggan");
    expect(builder.is).toHaveBeenCalledWith("lat", null);
    expect(builder.not).toHaveBeenCalledWith("alamat", "is", null);
    expect(builder.neq).toHaveBeenCalledWith("alamat", "");
    expect(result).toEqual([{ id: "p1", alamat: "Jl. Mawar" }]);
  });

  it("fallback ke [] saat data null", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: null }));
    expect(await fetchPelangganNeedingGeocode()).toEqual([]);
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("gagal") }));
    await expect(fetchPelangganNeedingGeocode()).rejects.toThrow("gagal");
  });
});

describe("setPelangganLocation", () => {
  it("melempar error saat id kosong", async () => {
    await expect(
      setPelangganLocation(null as never, { lat: 1, lng: 2, source: "auto" }),
    ).rejects.toThrow("id pelanggan wajib diisi.");
    expect(supabaseMock.from).not.toHaveBeenCalled();
  });

  it("update lat/lng/geocode_source/geocoded_at", async () => {
    const builder = makeBuilder({ data: { id: "p1" }, error: null });
    supabaseMock.from.mockReturnValueOnce(builder);

    await setPelangganLocation("p1", { lat: -7.44, lng: 112.71, source: "auto" });

    const payload = builder.update.mock.calls[0][0];
    expect(payload.lat).toBe(-7.44);
    expect(payload.lng).toBe(112.71);
    expect(payload.geocode_source).toBe("auto");
    expect(payload.geocoded_at).toBeDefined();
    expect(builder.eq).toHaveBeenCalledWith("id", "p1");
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(
      makeBuilder({ data: null, error: new Error("gagal update") }),
    );
    await expect(setPelangganLocation("p1", { lat: 1, lng: 2, source: "auto" })).rejects.toThrow(
      "gagal update",
    );
  });
});

describe("fetchPelangganNamaNeedingGeocode", () => {
  it("query pelanggan dengan lat null DAN (alamat null ATAU kosong)", async () => {
    const builder = makeBuilder({ data: [{ id: "p1", nama: "Azizah Indramayu" }], error: null });
    supabaseMock.from.mockReturnValueOnce(builder);

    const result = await fetchPelangganNamaNeedingGeocode();

    expect(supabaseMock.from).toHaveBeenCalledWith("pelanggan");
    expect(builder.is).toHaveBeenCalledWith("lat", null);
    expect(builder.or).toHaveBeenCalledWith("alamat.is.null,alamat.eq.");
    expect(result).toEqual([{ id: "p1", nama: "Azizah Indramayu" }]);
  });

  it("fallback ke [] saat data null", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: null }));
    expect(await fetchPelangganNamaNeedingGeocode()).toEqual([]);
  });

  it("melempar error dari Supabase", async () => {
    supabaseMock.from.mockReturnValueOnce(makeBuilder({ data: null, error: new Error("gagal") }));
    await expect(fetchPelangganNamaNeedingGeocode()).rejects.toThrow("gagal");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const { fetchBukuPotonganData, upsertExpectedStok } = await import("./api");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
});

describe("fetchBukuPotonganData", () => {
  function mockAllSources(
    stokData,
    expData,
    expError = null,
    soldData = {},
    soldError = null,
    dikirimData = {},
    dikirimError = null,
  ) {
    supabaseMock.from.mockImplementation((table) => {
      if (table === "stok_warna") return makeBuilder({ data: stokData, error: null });
      if (table === "expected_stok") return makeBuilder({ data: expData, error: expError });
      return makeBuilder({ data: null, error: null });
    });
    supabaseMock.rpc.mockImplementation((name) => {
      if (name === "get_keep_terkirim_summary_by_variant") {
        return Promise.resolve({ data: dikirimData, error: dikirimError });
      }
      return Promise.resolve({ data: soldData, error: soldError });
    });
  }

  it("mengembalikan stokRows, expectedRows, soldMap, dikirimMap, tableError=false saat semua sukses", async () => {
    const stokRows = [
      { kode: "D-01", size: "Midi", warna: "_", gudang: 5, cideng: 2, tegalgubug: 1 },
    ];
    const expRows = [{ kode: "D-01", size: "Midi", warna: "_", expected_qty: 10 }];
    const soldMap = { "D-01": { Midi: { _: 4 } } };
    // Dikirim (keep terkirim) DIPISAH dari soldMap — sumber RPC beda, jadi
    // dipastikan tidak ketuker/ketimpa satu sama lain.
    const dikirimMap = { "D-01": { Midi: { _: 2 } } };
    mockAllSources(stokRows, expRows, null, soldMap, null, dikirimMap);

    const result = await fetchBukuPotonganData();

    expect(result.stokRows).toEqual(stokRows);
    expect(result.expectedRows).toEqual(expRows);
    expect(result.soldMap).toBe(soldMap);
    expect(result.dikirimMap).toBe(dikirimMap);
    expect(result.tableError).toBe(false);
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_sold_summary_by_variant");
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_keep_terkirim_summary_by_variant");
  });

  it("tableError=true saat expected_stok mengembalikan error code 42P01 (tabel belum ada)", async () => {
    const pgError = { code: "42P01", message: "table not found" };
    mockAllSources([{ kode: "D-01" }], null, pgError);

    const result = await fetchBukuPotonganData();

    expect(result.tableError).toBe(true);
    expect(result.expectedRows).toEqual([]);
  });

  it("data null → stokRows & expectedRows fallback ke [], soldMap & dikirimMap fallback ke {}", async () => {
    mockAllSources(null, null, null, null, null, null);

    const result = await fetchBukuPotonganData();

    expect(result.stokRows).toEqual([]);
    expect(result.expectedRows).toEqual([]);
    expect(result.soldMap).toEqual({});
    expect(result.dikirimMap).toEqual({});
    expect(result.tableError).toBe(false);
  });

  it("RPC get_sold_summary_by_variant gagal → soldMap fallback ke {} (tidak melempar error)", async () => {
    mockAllSources([{ kode: "D-01" }], [{ kode: "D-01" }], null, null, new Error("rpc fail"));

    const result = await fetchBukuPotonganData();

    expect(result.soldMap).toEqual({});
  });

  it("RPC get_keep_terkirim_summary_by_variant gagal → dikirimMap fallback ke {} (tidak melempar error)", async () => {
    mockAllSources(
      [{ kode: "D-01" }],
      [{ kode: "D-01" }],
      null,
      {},
      null,
      null,
      new Error("rpc fail"),
    );

    const result = await fetchBukuPotonganData();

    expect(result.dikirimMap).toEqual({});
  });
});

describe("fetchBukuPotonganData lebih dari 1000 baris", () => {
  it("membaca semua halaman expected_stok dan stok_warna", async () => {
    const big = Array.from({ length: 1500 }, (_, i) => ({
      kode: `D-${i}`,
      size: "Midi",
      warna: "_",
      expected_qty: 1,
    }));
    supabaseMock.from.mockImplementation(() => {
      const b = makeBuilder({ data: null, error: null });
      b.range = vi.fn((from, to) => makeBuilder({ data: big.slice(from, to + 1), error: null }));
      return b;
    });
    const result = await fetchBukuPotonganData();
    expect(result.expectedRows).toHaveLength(1500);
    expect(result.stokRows).toHaveLength(1500);
  });
});

describe("upsertExpectedStok", () => {
  it("upsert ke expected_stok dengan updated_at & mengembalikan rows", async () => {
    const upsertBuilder = makeBuilder({ data: null, error: null });
    supabaseMock.from.mockReturnValue(upsertBuilder);

    const rows = [{ kode: "D-01", size: "Midi", warna: "_", expected_qty: 10 }];
    const result = await upsertExpectedStok(rows);

    expect(supabaseMock.from).toHaveBeenCalledWith("expected_stok");
    expect(upsertBuilder.upsert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ kode: "D-01", expected_qty: 10, updated_at: expect.any(String) }),
      ]),
      { onConflict: "kode,size,warna" },
    );
    expect(result[0].updated_at).toBeTypeOf("string");
  });

  it("melempar error saat upsert gagal", async () => {
    const errBuilder = makeBuilder({ data: null, error: new Error("upsert fail") });
    supabaseMock.from.mockReturnValue(errBuilder);

    await expect(
      upsertExpectedStok([{ kode: "X", size: "Midi", warna: "_", expected_qty: 0 }]),
    ).rejects.toThrow("upsert fail");
  });
});

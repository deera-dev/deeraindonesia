import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const {
  fetchAllStokWarna,
  saveStokOpname,
  fetchJahitDikerjakan,
  planOpnameOverflow,
  fetchCycleCountChecked,
  fetchCycleCountKategori,
  fetchStokOpnameCounted,
  markStokOpnameCounted,
  resetStokOpnameCounted,
  subscribeStokOpnameCounted,
} = await import("./api");
const { syntheticStokId } = await import("./utils");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
});

describe("fetchAllStokWarna", () => {
  it("mengembalikan semua baris stok_warna", async () => {
    const rows = [{ id: "1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 5 }];
    supabaseMock.from.mockReturnValue(makeBuilder({ data: rows, error: null }));

    expect(await fetchAllStokWarna()).toEqual(rows);
  });

  it("mengembalikan [] saat data null", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: null }));
    expect(await fetchAllStokWarna()).toEqual([]);
  });
});

describe("saveStokOpname", () => {
  // Upsert stok_warna + audit log sekarang 1 RPC atomik lewat Edge
  // Function stok-opname-crud -> save_stok_opname (sudah diverifikasi
  // langsung di DB saat nulis migrationnya — ON CONFLICT (kode,size,warna),
  // BUKAN id, jadi baris lama+baru campur aman dalam 1 batch; alasan "2
  // request terpisah" versi JS lama sudah gak relevan lagi, lihat
  // supabase/migrations/20261120_save_stok_opname.sql). Test di sini fokus
  // ke logika yang TETAP di JS: merge changed+existing jadi before/after,
  // fallback 0, decode id sintetik — lalu bentuk payload yang dikirim.
  const stokRows = [
    {
      id: "r1",
      kode: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      gudang: 3,
      cideng: 2,
      tegalgubug: 1,
    },
    {
      id: "r2",
      kode: "D-01-OSK",
      size: "Gamis",
      warna: "MERAH",
      gudang: 5,
      cideng: 0,
      tegalgubug: 0,
    },
    { id: "r3", kode: "D-02-OSK", size: "Midi", warna: "_", gudang: 10, cideng: 5, tegalgubug: 2 },
  ];

  it("mengembalikan count=0 saat changed kosong (early return)", async () => {
    const result = await saveStokOpname({ changed: {}, stokRows });
    expect(result).toEqual({ count: 0 });
    expect(supabaseMock.functions.invoke).not.toHaveBeenCalled();
  });

  it("kirim action 'save' dengan rows hasil merge changed+existing, mengembalikan count", async () => {
    const result = await saveStokOpname({
      changed: {
        r1: { gudang: 10 },
        r3: { cideng: 8, tegalgubug: 3 },
      },
      stokRows,
    });

    expect(result).toEqual({ count: 2 });
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("stok-opname-crud", {
      body: {
        action: "save",
        input: {
          rows: expect.arrayContaining([
            expect.objectContaining({
              kode: "D-01-OSK",
              size: "Midi",
              warna: "HITAM",
              after: { gudang: 10, cideng: 2, tegalgubug: 1, ngorder: 0 },
            }),
            expect.objectContaining({
              kode: "D-02-OSK",
              size: "Midi",
              warna: "_",
              after: { gudang: 10, cideng: 8, tegalgubug: 3, ngorder: 0 },
            }),
          ]),
        },
      },
    });
  });

  // BUG FIX (November 2026, laporan admin: "saya input ngorder stock opname
  // tapi tidak bertambah sama sekali... ga ada errornya ini, tapi stoknya ga
  // bertambah") — merged value di sini SEMPAT cuma hardcode
  // gudang/cideng/tegalgubug, jadi vals.ngorder yang diketik admin tidak
  // pernah ikut terkirim.
  it("payload ikut mengirim ngorder yang berubah (bukan cuma gudang/cideng/tegalgubug)", async () => {
    await saveStokOpname({ changed: { r1: { ngorder: 7 } }, stokRows });

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
      "stok-opname-crud",
      expect.objectContaining({
        body: expect.objectContaining({
          input: {
            rows: expect.arrayContaining([
              expect.objectContaining({
                after: { gudang: 3, cideng: 2, tegalgubug: 1, ngorder: 7 },
              }),
            ]),
          },
        }),
      }),
    );
  });

  it("baris tanpa ngorder sebelumnya (undefined) fallback ke 0, bukan dibiarkan tak terkirim", async () => {
    await saveStokOpname({ changed: { r2: { gudang: 6 } }, stokRows });

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
      "stok-opname-crud",
      expect.objectContaining({
        body: expect.objectContaining({
          input: {
            rows: expect.arrayContaining([
              expect.objectContaining({
                kode: "D-01-OSK",
                size: "Gamis",
                after: expect.objectContaining({ gudang: 6, ngorder: 0 }),
              }),
            ]),
          },
        }),
      }),
    );
  });

  it("mencatat cycle_count_checked per kode+lokasi yang disentuh sesi ini", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });
    const upsertBuilder = makeBuilder({ data: null, error: null });
    supabaseMock.from.mockReturnValue(upsertBuilder);

    await saveStokOpname({
      changed: {
        r1: { gudang: 10 },
        r3: { cideng: 8, tegalgubug: 3 },
      },
      stokRows,
    });

    const cycleCountCall = upsertBuilder.upsert.mock.calls.find(([rows]) =>
      rows.some((r) => "location" in r),
    );
    expect(cycleCountCall).toBeDefined();
    const [rows, opts] = cycleCountCall;
    expect(opts).toEqual({ onConflict: "kode,location" });
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kode: "D-01-OSK", location: "gudang" }),
        expect.objectContaining({ kode: "D-02-OSK", location: "cideng" }),
        expect.objectContaining({ kode: "D-02-OSK", location: "tegalgubug" }),
      ]),
    );
  });

  it("gagal catat cycle_count_checked TIDAK membatalkan simpan stok opname", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });
    const upsertBuilder = makeBuilder({ data: null, error: null });
    upsertBuilder.upsert = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: "cycle count fail" } });
    supabaseMock.from.mockReturnValue(upsertBuilder);
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await saveStokOpname({ changed: { r1: { gudang: 10 } }, stokRows });

    expect(result).toEqual({ count: 1 });
    spy.mockRestore();
  });

  it("Edge Function balikin error di level network -> melempar error", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: new Error("network gagal"),
    });

    await expect(saveStokOpname({ changed: { r1: { gudang: 1 } }, stokRows })).rejects.toThrow(
      "network gagal",
    );
  });

  it("Edge Function balikin {error} di body -> melempar error dgn pesannya", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "upsert fail" },
      error: null,
    });

    await expect(saveStokOpname({ changed: { r1: { gudang: 1 } }, stokRows })).rejects.toThrow(
      "upsert fail",
    );
  });

  it("baris placeholder (id sintetik): payload tanpa kolom id, kode/size/warna didecode dari id", async () => {
    const newId = syntheticStokId("D-33-POL", "Midi", "HITAM");
    const stokRowsWithPlaceholder = [
      ...stokRows,
      {
        id: newId,
        kode: "D-33-POL",
        size: "Midi",
        warna: "HITAM",
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
      },
    ];

    const result = await saveStokOpname({
      changed: { [newId]: { gudang: 7 } },
      stokRows: stokRowsWithPlaceholder,
    });

    expect(result).toEqual({ count: 1 });
    const { rows } = supabaseMock.functions.invoke.mock.calls[0][1].body.input;
    expect(rows).toHaveLength(1);
    expect(rows[0]).not.toHaveProperty("id");
    expect(rows[0]).toMatchObject({
      kode: "D-33-POL",
      size: "Midi",
      warna: "HITAM",
      after: { gudang: 7, cideng: 0, tegalgubug: 0, ngorder: 0 },
    });
  });

  it("baris placeholder: before dianggap 0 di semua lokasi", async () => {
    const newId = syntheticStokId("D-33-POL", "Gamis", "_");
    const stokRowsWithPlaceholder = [
      ...stokRows,
      {
        id: newId,
        kode: "D-33-POL",
        size: "Gamis",
        warna: "_",
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
      },
    ];

    await saveStokOpname({
      changed: { [newId]: { gudang: 12 } },
      stokRows: stokRowsWithPlaceholder,
    });

    const { rows } = supabaseMock.functions.invoke.mock.calls[0][1].body.input;
    expect(rows[0].before).toEqual({ gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 });
    expect(rows[0].after).toEqual({ gudang: 12, cideng: 0, tegalgubug: 0, ngorder: 0 });
  });

  it("batch campuran (baris lama + baris placeholder baru) tetap 1 request, bukan 2 lagi", async () => {
    const newId = syntheticStokId("D-33-POL", "Midi", "HITAM");
    const stokRowsWithPlaceholder = [
      ...stokRows,
      {
        id: newId,
        kode: "D-33-POL",
        size: "Midi",
        warna: "HITAM",
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
      },
    ];

    const result = await saveStokOpname({
      changed: { r1: { gudang: 10 }, [newId]: { gudang: 7 } },
      stokRows: stokRowsWithPlaceholder,
    });

    expect(result).toEqual({ count: 2 });
    expect(supabaseMock.functions.invoke).toHaveBeenCalledTimes(1);
    const { rows } = supabaseMock.functions.invoke.mock.calls[0][1].body.input;
    expect(rows).toHaveLength(2);
  });

  it("baris placeholder: tetap bisa disimpan walau caller lupa sertakan row-nya di stokRows (fallback decode dari id)", async () => {
    const newId = syntheticStokId("D-40-ABC", "Midi Jumbo", "BIRU");
    const result = await saveStokOpname({ changed: { [newId]: { cideng: 4 } }, stokRows });

    expect(result).toEqual({ count: 1 });
    const { rows } = supabaseMock.functions.invoke.mock.calls[0][1].body.input;
    expect(rows[0]).toMatchObject({
      kode: "D-40-ABC",
      size: "Midi Jumbo",
      warna: "BIRU",
      after: { gudang: 0, cideng: 4, tegalgubug: 0, ngorder: 0 },
    });
    expect(rows[0]).not.toHaveProperty("id");
  });
});

describe("fetchJahitDikerjakan", () => {
  it("mengembalikan semua baris dari view v_jahit_dikerjakan", async () => {
    const rows = [
      { kode: "D-01-OSK", size: "Midi", total_dikerjakan: 12 },
      { kode: "D-02-OSK", size: "Gamis", total_dikerjakan: 5 },
    ];
    supabaseMock.from.mockReturnValue(makeBuilder({ data: rows, error: null }));

    expect(await fetchJahitDikerjakan()).toBe(rows);
    expect(supabaseMock.from).toHaveBeenCalledWith("v_jahit_dikerjakan");
  });

  it("mengembalikan [] saat data null", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: null }));
    expect(await fetchJahitDikerjakan()).toEqual([]);
  });

  it("melempar error saat query gagal", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: new Error("view error") }));
    await expect(fetchJahitDikerjakan()).rejects.toThrow("view error");
  });
});

describe("fetchCycleCountChecked", () => {
  it("mengembalikan semua baris cycle_count_checked", async () => {
    const rows = [{ kode: "D-01", location: "gudang", checked_at: "2026-01-01T00:00:00Z" }];
    supabaseMock.from.mockReturnValue(makeBuilder({ data: rows, error: null }));

    expect(await fetchCycleCountChecked()).toBe(rows);
    expect(supabaseMock.from).toHaveBeenCalledWith("cycle_count_checked");
  });

  it("mengembalikan [] saat data null", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: null }));
    expect(await fetchCycleCountChecked()).toEqual([]);
  });

  it("melempar error saat query gagal", async () => {
    supabaseMock.from.mockReturnValue(
      makeBuilder({ data: null, error: new Error("checked error") }),
    );
    await expect(fetchCycleCountChecked()).rejects.toThrow("checked error");
  });
});

describe("fetchCycleCountKategori", () => {
  it("memanggil RPC get_cycle_count_kategori dengan p_days", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: { "D-01": "A" }, error: null });

    const result = await fetchCycleCountKategori(60);

    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_cycle_count_kategori", { p_days: 60 });
    expect(result).toEqual({ "D-01": "A" });
  });

  it("default 90 hari kalau tidak diisi", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: {}, error: null });
    await fetchCycleCountKategori();
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_cycle_count_kategori", { p_days: 90 });
  });

  it("mengembalikan {} saat data null", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: null, error: null });
    expect(await fetchCycleCountKategori()).toEqual({});
  });

  it("melempar error saat RPC gagal", async () => {
    supabaseMock.rpc.mockResolvedValue({ data: null, error: new Error("rpc error") });
    await expect(fetchCycleCountKategori()).rejects.toThrow("rpc error");
  });
});

describe("planOpnameOverflow (hitungan di backend)", () => {
  it("memanggil RPC plan_opname_overflow", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({
      data: { overflow: true, sizes: [{ size: "Midi" }] },
      error: null,
    });
    const changes = [{ size: "Midi", warna: "HITAM", next: 4 }];
    await expect(planOpnameOverflow({ kode: "K", loc: "cideng", changes })).resolves.toEqual({
      overflow: true,
      sizes: [{ size: "Midi" }],
    });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("plan_opname_overflow", {
      p_kode: "K",
      p_loc: "cideng",
      p_changes: changes,
    });
  });
  it("tanpa perubahan: tidak memanggil RPC", async () => {
    await expect(planOpnameOverflow({ kode: "K", loc: "cideng", changes: [] })).resolves.toEqual({
      overflow: false,
      sizes: [],
    });
  });
  it("throws saat error", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ data: null, error: new Error("x") });
    await expect(
      planOpnameOverflow({
        kode: "K",
        loc: "cideng",
        changes: [{ size: "M", warna: "A", next: 1 }],
      }),
    ).rejects.toThrow("x");
  });
});

// Progress stok opname shared lintas akun (bukan Zustand persist lokal
// lagi) -- admin: "saya mau semua akun sync, jadi progressnya sama".
describe("fetchStokOpnameCounted / markStokOpnameCounted / resetStokOpnameCounted", () => {
  it("fetchStokOpnameCounted mengambil semua baris", async () => {
    const rows = [{ location: "gudang", kode: "D-01", selisih: 0, checked_at: "2026-11-29" }];
    supabaseMock.from.mockReturnValue(makeBuilder({ data: rows, error: null }));
    expect(await fetchStokOpnameCounted()).toBe(rows);
    expect(supabaseMock.from).toHaveBeenCalledWith("stok_opname_counted");
  });

  it("fetchStokOpnameCounted mengembalikan [] saat data null", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: null }));
    expect(await fetchStokOpnameCounted()).toEqual([]);
  });

  it("fetchStokOpnameCounted melempar error", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: new Error("boom") }));
    await expect(fetchStokOpnameCounted()).rejects.toThrow("boom");
  });

  it("markStokOpnameCounted upsert dgn onConflict location,kode", async () => {
    const builder = makeBuilder({ data: null, error: null });
    supabaseMock.from.mockReturnValue(builder);
    await markStokOpnameCounted({
      location: "gudang",
      kode: "D-01",
      selisih: -2,
      email: "a@b.com",
      name: "A",
    });
    expect(supabaseMock.from).toHaveBeenCalledWith("stok_opname_counted");
    expect(builder.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        location: "gudang",
        kode: "D-01",
        selisih: -2,
        checked_by_email: "a@b.com",
        checked_by_name: "A",
      }),
      { onConflict: "location,kode" },
    );
  });

  it("markStokOpnameCounted melempar error", async () => {
    supabaseMock.from.mockReturnValue(
      makeBuilder({ data: null, error: new Error("gagal upsert") }),
    );
    await expect(markStokOpnameCounted({ location: "gudang", kode: "D-01" })).rejects.toThrow(
      "gagal upsert",
    );
  });

  it("resetStokOpnameCounted menghapus baris berdasar location saja", async () => {
    const builder = makeBuilder({ data: null, error: null });
    supabaseMock.from.mockReturnValue(builder);
    await resetStokOpnameCounted("gudang");
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("location", "gudang");
  });

  it("resetStokOpnameCounted melempar error", async () => {
    supabaseMock.from.mockReturnValue(makeBuilder({ data: null, error: new Error("gagal hapus") }));
    await expect(resetStokOpnameCounted("gudang")).rejects.toThrow("gagal hapus");
  });

  it("subscribeStokOpnameCounted mendengar perubahan tabel, unsubscribe melepas channel", () => {
    const unsub = subscribeStokOpnameCounted(vi.fn());
    const channel = supabaseMock.channel.mock.results[0].value;
    expect(channel.on.mock.calls[0][1]).toEqual({
      event: "*",
      schema: "public",
      table: "stok_opname_counted",
    });
    unsub();
    expect(supabaseMock.removeChannel).toHaveBeenCalledWith(channel);
  });
});

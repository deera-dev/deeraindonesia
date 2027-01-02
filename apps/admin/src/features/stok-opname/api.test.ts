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
  checkStokSemua,
  fetchBukuPotongan,
} = await import("./api");
const { syntheticStokId } = await import("./utils");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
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

  it("settles checked new production together with the count, in one call", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ data: { count: 1, checked: 1 }, error: null });
    const checked = [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM" }];
    await saveStokOpname({ changed: { r1: { gudang: 1 } }, stokRows, checked });
    const [name, args] = supabaseMock.rpc.mock.calls[0];
    expect(name).toBe("save_stock_count");
    expect(args.p_checked).toEqual(checked);
    expect(args.p_rows[0]).toMatchObject({
      before: { gudang: 3 },
      after: { gudang: 1, cideng: 2 },
    });
    const saves = supabaseMock.functions.invoke.mock.calls.filter(
      ([, o]) => o.body.action === "save",
    );
    expect(saves).toHaveLength(0);
  });

  it("settles a match without changing stock", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ data: { count: 0, checked: 1 }, error: null });
    const checked = [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM" }];
    await saveStokOpname({ changed: {}, stokRows, checked });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("save_stock_count", {
      p_rows: [],
      p_checked: checked,
    });
  });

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
    supabaseMock.functions.invoke.mockResolvedValue({ data: { data: { ok: true } }, error: null });

    await saveStokOpname({
      changed: {
        r1: { gudang: 10 },
        r3: { cideng: 8, tegalgubug: 3 },
      },
      stokRows,
    });

    expect(supabaseMock.functions.invoke).toHaveBeenLastCalledWith("stok-opname-crud", {
      body: {
        action: "mark-cycle-checked",
        input: {
          pairs: [
            { kode: "D-01-OSK", location: "gudang" },
            { kode: "D-02-OSK", location: "cideng" },
            { kode: "D-02-OSK", location: "tegalgubug" },
          ],
        },
      },
    });
  });

  it("gagal catat cycle_count_checked TIDAK membatalkan simpan stok opname", async () => {
    supabaseMock.functions.invoke
      .mockResolvedValueOnce({ data: { data: { ok: true } }, error: null })
      .mockResolvedValueOnce({ data: { error: "cycle count fail" }, error: null });
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await saveStokOpname({ changed: { r1: { gudang: 10 } }, stokRows });

    expect(result).toEqual({ count: 1 });
    expect(spy).toHaveBeenCalled();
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
    const { rows } = (supabaseMock.functions.invoke.mock.calls[0] as any[])[1].body.input;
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

    const { rows } = (supabaseMock.functions.invoke.mock.calls[0] as any[])[1].body.input;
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
    const saves = supabaseMock.functions.invoke.mock.calls.filter(
      ([, { body }]: any) => body.action === "save",
    );
    expect(saves).toHaveLength(1);
    const { rows } = (saves![0] as any[])[1].body.input;
    expect(rows).toHaveLength(2);
  });

  it("baris placeholder: tetap bisa disimpan walau caller lupa sertakan row-nya di stokRows (fallback decode dari id)", async () => {
    const newId = syntheticStokId("D-40-ABC", "Midi Jumbo", "BIRU");
    const result = await saveStokOpname({ changed: { [newId]: { cideng: 4 } }, stokRows });

    expect(result).toEqual({ count: 1 });
    const { rows } = (supabaseMock.functions.invoke.mock.calls[0] as any[])[1].body.input;
    expect(rows[0]).toMatchObject({
      kode: "D-40-ABC",
      size: "Midi Jumbo",
      warna: "BIRU",
      after: { gudang: 0, cideng: 4, tegalgubug: 0, ngorder: 0 },
    });
    expect(rows[0]).not.toHaveProperty("id");
  });
});

function reply(data) {
  supabaseMock.functions.invoke.mockResolvedValueOnce({ data: { data }, error: null });
}

function lastBody() {
  const calls = supabaseMock.functions.invoke.mock.calls;
  const [name, { body }] = calls[calls.length - 1] as any[];
  return { name, ...body };
}

describe("baca & tulis lewat stok-opname-crud", () => {
  it.each([
    ["fetchAllStokWarna", () => fetchAllStokWarna(), "stok-warna", undefined, [{ id: "r1" }]],
    ["fetchJahitDikerjakan", () => fetchJahitDikerjakan(), "jahit-dikerjakan", undefined, []],
    ["fetchCycleCountChecked", () => fetchCycleCountChecked(), "cycle-checked", undefined, []],
    [
      "fetchCycleCountKategori()",
      () => fetchCycleCountKategori(),
      "cycle-kategori",
      { days: 90 },
      {},
    ],
    [
      "fetchCycleCountKategori(30)",
      () => fetchCycleCountKategori(30),
      "cycle-kategori",
      { days: 30 },
      {},
    ],
    ["fetchBukuPotongan", () => fetchBukuPotongan(), "buku-potongan", undefined, { rows: {} }],
    ["fetchStokOpnameCounted", () => fetchStokOpnameCounted(), "counted-list", undefined, []],
  ])("%s", async (_label, run, action, input, data) => {
    reply(data);
    await expect(run()).resolves.toEqual(data);
    expect(lastBody()).toEqual({ name: "stok-opname-crud", action, input });
  });

  it("the book leaves out rejects, in Gudang only for rows that don't start from a count", async () => {
    const entry = { expected: 10, seharusnya: 10, byLocation: { gudang: { seharusnya: 10 } } };
    reply({
      rows: { A__Midi__HITAM: entry, A__Midi__PUTIH: entry },
      sizes: {},
      kodes: { A: { expected: 20, seharusnya: 20 } },
    });
    supabaseMock.from.mockImplementation((table) =>
      makeBuilder({
        data:
          table === "finishing_reject"
            ? [
                { kode: "A", size: "Midi", warna: "HITAM", qty: 2 },
                { kode: "A", size: "Midi", warna: "PUTIH", qty: 1 },
              ]
            : [{ kode: "A", size: "Midi", warna: "PUTIH" }],
        error: null,
      }),
    );
    const buku = await fetchBukuPotongan();
    expect(buku.kodes.A).toMatchObject({ seharusnya: 17, reject: 3 });
    expect(buku.rows.A__Midi__HITAM).toMatchObject({
      seharusnya: 8,
      byLocation: { gudang: { seharusnya: 8 } },
    });
    expect(buku.rows.A__Midi__PUTIH).toMatchObject({
      seharusnya: 9,
      byLocation: { gudang: { seharusnya: 10 } },
    });
  });

  it("planOpnameOverflow & checkStokSemua: tanpa perubahan tidak memanggil server", async () => {
    await expect(planOpnameOverflow({ kode: "A", loc: "gudang", changes: [] })).resolves.toEqual({
      overflow: false,
      sizes: [],
    });
    await expect(checkStokSemua({ kode: "A", rows: [] })).resolves.toEqual({ over: [] });
    expect(supabaseMock.functions.invoke).not.toHaveBeenCalled();
  });

  it("planOpnameOverflow & checkStokSemua: meneruskan isian ke server", async () => {
    const changes = [{ size: "Midi", warna: "_", qty: 2 }];
    reply({ overflow: true, sizes: ["Midi"] });
    await expect(
      planOpnameOverflow({ kode: "A", loc: "gudang", changes: changes as never }),
    ).resolves.toEqual({
      overflow: true,
      sizes: ["Midi"],
    });
    expect(lastBody()).toEqual({
      name: "stok-opname-crud",
      action: "plan-overflow",
      input: { kode: "A", loc: "gudang", changes },
    });
    reply({ over: [] });
    await checkStokSemua({ kode: "A", rows: [1] as never });
    expect(lastBody().input).toEqual({ kode: "A", rows: [1] as never });
  });

  it("markStokOpnameCounted mengirim lokasi, kode, selisih (identitas diambil server)", async () => {
    reply({ ok: true });
    await markStokOpnameCounted({
      location: "gudang",
      kode: "A",
      selisih: undefined,
      email: "x@deera.id",
      name: "X",
    });
    expect(lastBody()).toEqual({
      name: "stok-opname-crud",
      action: "counted-mark",
      input: { location: "gudang", kode: "A", selisih: null },
    });
  });

  it("resetStokOpnameCounted mengirim lokasi", async () => {
    reply({ ok: true });
    await resetStokOpnameCounted("cideng");
    expect(lastBody()).toEqual({
      name: "stok-opname-crud",
      action: "counted-reset",
      input: { location: "cideng" },
    });
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "Lokasi tidak valid." },
      error: null,
    });
    await expect(resetStokOpnameCounted("mars")).rejects.toThrow("Lokasi tidak valid.");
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

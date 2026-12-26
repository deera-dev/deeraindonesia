import { describe, expect, it } from "vitest";
import { requireUser } from "../_shared/auth.ts";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import {
  benarkanSumber,
  bukuPotongan,
  createPengiriman,
  deletePengiriman,
  listPengiriman,
  moveLokasi,
  pasarRestock,
  saveExpected,
  updatePengiriman,
} from "./stok.ts";

describe("requireUser", () => {
  it("rejects a caller without a session", async () => {
    const { db } = fakeDb([]);
    await expect(requireUser(db)).rejects.toThrow("Sesi login sudah habis");
  });

  it("lets a signed-in caller through", async () => {
    const { db } = fakeDb([], { id: "u1" });
    await expect(requireUser(db)).resolves.toBeUndefined();
  });
});

describe("pasarRestock", () => {
  it("returns empty lists without a market and skips the database", async () => {
    const { db, raw } = fakeDb([]);
    expect(await pasarRestock(db, { market: null, target: 5 })).toEqual({
      restock: [],
      tidak_bergerak: [],
    });
    expect(raw.rpc).not.toHaveBeenCalled();
  });

  it("calls get_pasar_restock with the market and target", async () => {
    const { db, raw } = fakeDb([{ data: { restock: [1], tidak_bergerak: [] } }]);
    expect(await pasarRestock(db, { market: "cideng", target: 3 })).toEqual({
      restock: [1],
      tidak_bergerak: [],
    });
    expect(raw.rpc).toHaveBeenCalledWith("get_pasar_restock", { p_market: "cideng", p_target: 3 });
  });

  it("passes a database error on", async () => {
    const { db } = fakeDb([{ error: { message: "boom" } }]);
    await expect(pasarRestock(db, { market: "cideng", target: 3 })).rejects.toEqual({
      message: "boom",
    });
  });
});

describe("moveLokasi", () => {
  it("rejects unknown and identical locations", async () => {
    const { db } = fakeDb([]);
    await expect(moveLokasi(db, { fromLocation: "x", toLocation: "cideng" })).rejects.toThrow(
      "Lokasi tidak valid.",
    );
    await expect(moveLokasi(db, {})).rejects.toThrow("Lokasi tidak valid.");
    await expect(moveLokasi(db, { fromLocation: "gudang", toLocation: "gudang" })).rejects.toThrow(
      "tidak boleh sama",
    );
  });

  it("calls move_stok_lokasi", async () => {
    const { db, raw } = fakeDb([{ data: { moved: 4 } }]);
    expect(await moveLokasi(db, { fromLocation: "gudang", toLocation: "cideng" })).toEqual({
      moved: 4,
    });
    expect(raw.rpc).toHaveBeenCalledWith("move_stok_lokasi", { p_from: "gudang", p_to: "cideng" });
  });
});

describe("bukuPotongan", () => {
  it("reads stok, expected stok and both summaries", async () => {
    const { db, calls } = fakeDb([
      { data: [{ kode: "A" }] },
      { data: [{ kode: "A", expected_qty: 5 }] },
      { data: { A: {} } },
      { data: null },
    ]);
    expect(await bukuPotongan(db)).toEqual({
      stokRows: [{ kode: "A" }],
      expectedRows: [{ kode: "A", expected_qty: 5 }],
      soldMap: { A: {} },
      dikirimMap: {},
      tableError: false,
    });
    expect(calls.map((c) => c.table)).toEqual(["stok_warna", "expected_stok"]);
    expect(opArgs(calls[0], "range")).toEqual([[0, 999]]);
  });

  it("marks a missing expected_stok table instead of failing", async () => {
    const { db } = fakeDb([{ data: [] }, { error: { code: "42P01" } }, { data: {} }, { data: {} }]);
    const out = await bukuPotongan(db);
    expect(out.tableError).toBe(true);
    expect(out.expectedRows).toEqual([]);
  });

  it("shows empty summaries when a summary RPC fails", async () => {
    const { db } = fakeDb([
      { data: [] },
      { data: [] },
      { error: { message: "x" } },
      { error: { message: "y" } },
    ]);
    const out = await bukuPotongan(db);
    expect(out.soldMap).toEqual({});
    expect(out.dikirimMap).toEqual({});
  });

  it("fails on any other read error", async () => {
    const { db } = fakeDb([{ error: { code: "500" } }, { data: [] }, { data: {} }, { data: {} }]);
    await expect(bukuPotongan(db)).rejects.toEqual({ code: "500" });
  });
});

describe("saveExpected", () => {
  it("upserts the rows with a timestamp", async () => {
    const { db, calls } = fakeDb([{}]);
    const rows = await saveExpected(db, {
      rows: [{ kode: "A", size: "Midi", warna: "_", expected_qty: 4 }],
    });
    expect(rows[0]).toMatchObject({ kode: "A", size: "Midi", warna: "_", expected_qty: 4 });
    expect(typeof rows[0]!.updated_at).toBe("string");
    expect(opArgs(calls[0], "upsert")[0]![1]).toEqual({ onConflict: "kode,size,warna" });
  });

  it("rejects bad input", async () => {
    const { db } = fakeDb([]);
    await expect(saveExpected(db, {})).rejects.toThrow("tidak valid");
    await expect(
      saveExpected(db, { rows: [{ kode: "A", size: "Midi", warna: "_", expected_qty: "4" }] }),
    ).rejects.toThrow("Jumlah potongan tidak valid.");
  });
});

describe("benarkanSumber", () => {
  it("reads products, stok and batches page by page", async () => {
    const { db, calls } = fakeDb([{ data: [{ kode: "A" }] }, { data: [] }, { data: [] }]);
    expect(await benarkanSumber(db)).toEqual({
      products: [{ kode: "A" }],
      stokRows: [],
      batches: [],
    });
    expect(calls.map((c) => c.table)).toEqual(["products", "stok_warna", "produksi_batch"]);
  });
});

describe("pengiriman", () => {
  const payload = {
    tanggal: "2026-12-26",
    namaPenerima: "Toko A",
    jumlahKarung: 2,
    namaEkspedisi: "JNE",
    namaPengirim: "Budi",
  };

  it("lists with an optional date range", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "p1" }] }]);
    expect(await listPengiriman(db, { dateFrom: "2026-12-01", dateTo: "2026-12-31" })).toEqual([
      { id: "p1" },
    ]);
    expect(opArgs(calls[0], "gte")).toEqual([["tanggal", "2026-12-01"]]);
    expect(opArgs(calls[0], "lte")).toEqual([["tanggal", "2026-12-31"]]);
  });

  it("lists everything without dates", async () => {
    const { db, calls } = fakeDb([{ data: null }]);
    expect(await listPengiriman(db, {})).toEqual([]);
    expect(opArgs(calls[0], "gte")).toEqual([]);
  });

  it("creates through create_pengiriman with nulls for empty optionals", async () => {
    const { db, raw } = fakeDb([{ data: { id: "p1" } }]);
    await createPengiriman(db, payload);
    expect(raw.rpc).toHaveBeenCalledWith("create_pengiriman", {
      p_tanggal: "2026-12-26",
      p_nama_penerima: "Toko A",
      p_no_telp_penerima: null,
      p_alamat: null,
      p_pelanggan_id: null,
      p_jumlah_karung: 2,
      p_isi_karung: null,
      p_nama_ekspedisi: "JNE",
      p_nama_pengirim: "Budi",
    });
  });

  it("updates through update_pengiriman and needs an id", async () => {
    const { db, raw } = fakeDb([{ data: { id: "p1" } }]);
    await expect(updatePengiriman(db, payload)).rejects.toThrow("Pengiriman tidak ditemukan.");
    await updatePengiriman(db, { ...payload, id: "p1" });
    expect(raw.rpc).toHaveBeenCalledWith(
      "update_pengiriman",
      expect.objectContaining({ p_id: "p1", p_nama_penerima: "Toko A" }),
    );
  });

  it("deletes by id", async () => {
    const { db, calls } = fakeDb([{}]);
    expect(await deletePengiriman(db, { id: "p1" })).toEqual({ ok: true });
    expect(opArgs(calls[0], "eq")).toEqual([["id", "p1"]]);
  });
});

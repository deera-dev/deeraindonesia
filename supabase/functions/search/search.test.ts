import { describe, expect, it, vi } from "vitest";
import { type FakeCall, type FakeResult, fakeDb, opArgs } from "../_shared/fake-db.ts";
import { searchAdmin, searchPos } from "./search.ts";
import { ADMIN_SOURCES } from "./sources.ts";
import { isTypoOf, phoneDigits, searchWords } from "./words.ts";

function dbWith(tables: Record<string, FakeResult>) {
  const fake = fakeDb([]);
  const calls: FakeCall[] = [];
  const db = {
    from(table: string) {
      const one = fakeDb([tables[table] ?? { data: [] }]);
      const chain = one.raw.from(table);
      calls.push(one.calls[0]!);
      return chain;
    },
  };
  return { db: { ...fake.raw, ...db } as never, calls };
}

const tablesOf = (calls: FakeCall[]) => [...new Set(calls.map((c) => c.table))];

describe("words", () => {
  it("drops filler words unless nothing else is left", () => {
    expect(searchWords("mau cari Budi dong")).toEqual(["budi"]);
    expect(searchWords("cari")).toEqual(["cari"]);
  });

  it("accepts small typos only in longer words", () => {
    expect(isTypoOf("lestri", "lestari")).toBe(true);
    expect(isTypoOf("bdui", "budi")).toBe(true);
    expect(isTypoOf("abi", "adi")).toBe(false);
    expect(isTypoOf("d070", "d071")).toBe(false);
  });

  it("reads a phone number without its prefix", () => {
    expect(phoneDigits("+62 812-3456")).toBe("8123456");
    expect(phoneDigits("0812")).toBeNull();
    expect(phoneDigits("budi 0812345")).toBeNull();
  });
});

describe("searchAdmin", () => {
  it("asks nothing for an empty query", async () => {
    const { db, calls } = dbWith({});
    expect(await searchAdmin(db, { query: "  " })).toEqual({
      records: [],
      failed: [],
      isGuess: false,
    });
    expect(calls).toEqual([]);
  });

  it("looks for every word in every source", async () => {
    const { db, calls } = dbWith({
      pelanggan: { data: [{ id: "p1", nama: "Budi", no_hp: "0812", alamat: "Cirebon" }] },
    });
    const answer = await searchAdmin(db, { query: "budi cirebon" });
    expect(answer.records).toEqual([
      {
        kind: "customer",
        id: "p1",
        title: "Budi",
        detail: "0812 · Cirebon",
        status: null,
        date: null,
      },
    ]);
    expect(tablesOf(calls)).toHaveLength(ADMIN_SOURCES.length);
    expect(opArgs(calls[0], "or")).toEqual([
      ["nama.ilike.*budi*,no_hp.ilike.*budi*,alamat.ilike.*budi*"],
      ["nama.ilike.*cirebon*,no_hp.ilike.*cirebon*,alamat.ilike.*cirebon*"],
    ]);
  });

  it("only reads the kind that is named", async () => {
    const { db, calls } = dbWith({
      transfers: {
        data: [
          {
            id: "t1",
            transfer_no: "SJ-1",
            from_location: "gudang",
            to_location: "cideng",
            items: [{ kode: "D-007", qty: 6 }],
            status: "pending",
            created_at: "2026-12-22T01:00:00Z",
          },
        ],
      },
    });
    const { records } = await searchAdmin(db, { query: "transfer cideng" });
    expect(tablesOf(calls)).toEqual(["transfers"]);
    expect(records[0]).toMatchObject({
      title: "SJ-1",
      detail: "Gudang ke Cideng · 6 pcs · D-007",
      status: "pending",
    });
  });

  it("looks everywhere else when the named kind has nothing", async () => {
    const { db, calls } = dbWith({ pelanggan: { data: [{ id: "p1", nama: "Toko Madiun" }] } });
    const { records } = await searchAdmin(db, { query: "toko madiun" });
    expect(tablesOf(calls)).toHaveLength(ADMIN_SOURCES.length);
    expect(records.map((r) => r.title)).toEqual(["Toko Madiun"]);
  });

  it("finds product codes inside the items of a transfer, exact codes first", async () => {
    const { db, calls } = dbWith({});
    await searchAdmin(db, { query: "transfer d-007", kodes: ["D-007-PRS", 'x"},{'] });
    expect(opArgs(calls[0], "or")).toEqual([['items.cs."[{\\"kode\\":\\"D-007-PRS\\"}]"']]);
  });

  it("groups the sewing cards of one product", async () => {
    const card = { kode_produk: "D-007", status: "belum_assign", qty: 10 };
    const { db } = dbWith({
      jahit_cards: {
        data: [
          { ...card, id: "c1", karyawan_nama: "Siti" },
          { ...card, id: "c2", karyawan_nama: "Siti" },
          { ...card, id: "c3", karyawan_nama: null, status: "ready_finishing" },
        ],
      },
    });
    const { records } = await searchAdmin(db, { query: "kartu d-007" });
    expect(records.map((r) => [r.detail, r.status])).toEqual([
      ["2 kartu · 20 pcs · Siti", "penjahit"],
      ["1 kartu · 10 pcs · belum dibagikan", "setor"],
    ]);
  });

  it("gives a plan its stage and its code as title", async () => {
    const plan = { nomor: "S-1", nama: "Rempel", kode_produk: null, status: "planning" };
    const { db } = dbWith({
      sampel: {
        data: [
          { ...plan, id: "a" },
          { ...plan, id: "b", wo_sampel_at: "2026-12-20" },
          { ...plan, id: "c", status: "draft" },
          { ...plan, id: "d", status: "approved", kode_produk: "D-007" },
          { ...plan, id: "e", status: "approved", wo_selesai_at: "2026-12-21" },
          { ...plan, id: "f", status: "rejected" },
        ],
      },
    });
    const { records } = await searchAdmin(db, { query: "rencana rempel" });
    expect(records.map((r) => r.status)).toEqual([
      "rencana",
      "sampel",
      "sampel",
      "siap",
      "potong",
      "rejected",
    ]);
    expect(records[3]).toMatchObject({ title: "D-007", detail: "S-1 · Rempel" });
  });

  it("guesses a name when nothing fits", async () => {
    const { db } = dbWith({});
    const rows = [
      { id: "p1", nama: "Siti Lestari" },
      { id: "p2", nama: "Budi" },
    ];
    let asked = 0;
    const from = (db as { from: (t: string) => unknown }).from;
    (db as { from: unknown }).from = (table: string) => {
      if (table !== "pelanggan" || asked++ === 0) return from(table);
      return fakeDb([{ data: rows }]).raw.from(table);
    };
    const answer = await searchAdmin(db, { query: "sitti lestri" });
    expect(answer.isGuess).toBe(true);
    expect(answer.records.map((r) => r.id)).toEqual(["p1"]);
  });

  it("still answers when one table fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { db } = dbWith({
      toko: { error: { message: "boom" } },
      pelanggan: { data: [{ id: "p1", nama: "Budi" }] },
    });
    const answer = await searchAdmin(db, { query: "budi" });
    expect(answer.failed).toEqual(["shop"]);
    expect(answer.records).toHaveLength(1);
  });

  it("never lets typed signs into the filter", async () => {
    const { db, calls } = dbWith({});
    await searchAdmin(db, { query: "a),nama.eq.(x" });
    const filters = calls
      .flatMap((c) => opArgs(c, "or"))
      .flat()
      .join();
    expect(filters).not.toMatch(/[()]|\.eq\./);
  });
});

describe("searchPos", () => {
  it("reads only sales, without returns", async () => {
    const { db, calls } = dbWith({
      sales: {
        data: [
          {
            id: "s1",
            date: "2026-12-08",
            location: "cideng",
            buyer_name: null,
            items: [{ kode: "D-007", warna: [{ nama: "HITAM", qty: 2 }] }],
          },
        ],
      },
    });
    const { records } = await searchPos(db, { query: "0812 3456" });
    expect(tablesOf(calls)).toEqual(["sales"]);
    expect(opArgs(calls[0], "neq")).toEqual([["type", "retur"]]);
    expect(opArgs(calls[0], "or")).toEqual([["buyer_hp.ilike.*8123456*"]]);
    expect(records[0]).toMatchObject({
      title: "Tanpa nama",
      detail: "Cideng · 2 pcs · D-007",
      date: "2026-12-08",
    });
  });
});

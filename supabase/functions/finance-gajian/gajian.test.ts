import { describe, expect, it } from "vitest";
import {
  addCounts,
  currentCards,
  cutTotal,
  dbError,
  finishedTotal,
  listQueryFor,
  parseGajianId,
  parseIntakeChecks,
  parseKancingCandidates,
  parseKodes,
  parseOptionalKode,
  parseRemoveTeamInput,
  parseSaveRequestInput,
  parseSaveTeamInput,
  parseTeam,
  parseTeamPayload,
  pickKancingUpdates,
  rincianQueryFor,
  sumUpah,
  tableFor,
  uniqueKaryawanIds,
} from "./gajian.ts";

const G = "11111111-1111-4111-8111-111111111111";
const K = "22222222-2222-4222-8222-222222222222";
const R = "33333333-3333-4333-8333-333333333333";

describe("parseTeam / tableFor", () => {
  it("maps each team to its table", () => {
    expect(tableFor(parseTeam("potong"))).toBe("gaji_potong");
    expect(tableFor(parseTeam("qc"))).toBe("gaji_qc");
    expect(tableFor(parseTeam("kreatif"))).toBe("gaji_kreatif");
    expect(tableFor(parseTeam("cmt"))).toBe("gaji_cmt");
    expect(tableFor(parseTeam("finishing"))).toBe("gaji_finishing");
  });

  it("rejects an unknown team, including jahit which has its own RPC", () => {
    expect(() => parseTeam("jahit")).toThrow("Jenis tim tidak dikenal.");
    expect(() => parseTeam(undefined)).toThrow("Jenis tim tidak dikenal.");
  });
});

describe("parseTeamPayload", () => {
  it("keeps the potong fields the form sends", () => {
    const payload = {
      gajian_id: G,
      karyawan_id: K,
      jumlah_pola: 2,
      jumlah_sampel: 1,
      qty_potongan: 40,
      tarif_potongan: 4000,
      total_upah: 200000,
    };
    expect(parseTeamPayload("potong", payload)).toEqual(payload);
  });

  it("drops columns the team does not have", () => {
    const out = parseTeamPayload("kreatif", {
      gajian_id: G,
      jumlah_video: 1,
      status: "final",
      id: R,
    });
    expect(out).toEqual({ gajian_id: G, jumlah_video: 1 });
  });

  it("drops a product name sent by an old client and keeps the code", () => {
    const payload = { gajian_id: G, kode_produk: "D-01", nama_produk: "Gamis Lama" };
    expect(parseTeamPayload("qc", payload)).toEqual({ gajian_id: G, kode_produk: "D-01" });
  });

  it("requires gajian_id", () => {
    expect(() => parseTeamPayload("qc", { jumlah_pcs: 1 })).toThrow(
      "Periode gajian tidak ditemukan.",
    );
  });

  it("turns empty karyawan_id and dates into null", () => {
    expect(parseTeamPayload("potong", { gajian_id: G, karyawan_id: "" }).karyawan_id).toBeNull();
    const cmt = parseTeamPayload("cmt", { gajian_id: G, tanggal_kirim: "", tanggal_terima: null });
    expect(cmt).toEqual({ gajian_id: G, tanggal_kirim: null, tanggal_terima: null });
  });

  it("rejects negative or decimal numbers", () => {
    expect(() => parseTeamPayload("qc", { gajian_id: G, jumlah_pcs: -1 })).toThrow(
      "Angka harus bulat dan tidak boleh minus.",
    );
    expect(() => parseTeamPayload("qc", { gajian_id: G, total_upah: 1.5 })).toThrow(
      "Angka harus bulat dan tidak boleh minus.",
    );
  });

  it("rejects a bad karyawan id, date or text", () => {
    expect(() => parseTeamPayload("potong", { gajian_id: G, karyawan_id: "x" })).toThrow(
      "Karyawan tidak ditemukan.",
    );
    expect(() => parseTeamPayload("cmt", { gajian_id: G, tanggal_kirim: "24/12/2026" })).toThrow(
      "Tanggal tidak valid.",
    );
    expect(() => parseTeamPayload("qc", { gajian_id: G, catatan: 5 })).toThrow(
      "Isian teks tidak valid.",
    );
  });

  it("accepts finishing items as a list of objects", () => {
    const items = [{ kode_produk: "D-01", jumlah: 3 }];
    expect(parseTeamPayload("finishing", { gajian_id: G, items, total_upah: 9000 })).toEqual({
      gajian_id: G,
      items,
      total_upah: 9000,
    });
    expect(parseTeamPayload("finishing", { gajian_id: G, items: null }).items).toEqual([]);
    expect(() => parseTeamPayload("finishing", { gajian_id: G, items: ["x"] })).toThrow(
      "Daftar item finishing tidak valid.",
    );
  });

  it("treats a null number as 0", () => {
    expect(parseTeamPayload("qc", { gajian_id: G, jumlah_pcs: null }).jumlah_pcs).toBe(0);
  });
});

describe("parseSaveTeamInput / parseRemoveTeamInput", () => {
  it("reads team, id and payload", () => {
    expect(parseSaveTeamInput({ team: "qc", id: R, payload: { gajian_id: G } })).toEqual({
      team: "qc",
      id: R,
      payload: { gajian_id: G },
    });
  });

  it("treats a missing id as a new row", () => {
    expect(parseSaveTeamInput({ team: "qc", payload: { gajian_id: G } }).id).toBeNull();
    expect(parseSaveTeamInput({ team: "qc", id: "", payload: { gajian_id: G } }).id).toBeNull();
  });

  it("rejects a bad id", () => {
    expect(() => parseSaveTeamInput({ team: "qc", id: "abc", payload: { gajian_id: G } })).toThrow(
      "Data gaji tidak ditemukan.",
    );
    expect(() => parseRemoveTeamInput({ team: "cmt" })).toThrow("Data gaji tidak ditemukan.");
  });

  it("reads a remove request", () => {
    expect(parseRemoveTeamInput({ team: "cmt", id: R })).toEqual({ team: "cmt", id: R });
  });
});

describe("parseSaveRequestInput", () => {
  it("maps the request fields to table columns", () => {
    expect(
      parseSaveRequestInput({
        gajianId: G,
        pettycash: 100000,
        tambahan: [{ label: "Bonus", jumlah: 5000 }],
        kasbonDeductions: [{ kasbon_id: K, jumlah: 20000 }],
        totalRequest: 125000,
      }),
    ).toEqual({
      gajianId: G,
      update: {
        pettycash: 100000,
        tambahan: [{ label: "Bonus", jumlah: 5000 }],
        kasbon_deductions: [{ kasbon_id: K, jumlah: 20000 }],
        total_request: 125000,
      },
    });
  });

  it("fills missing numbers and lists", () => {
    expect(parseSaveRequestInput({ gajianId: G }).update).toEqual({
      pettycash: 0,
      tambahan: [],
      kasbon_deductions: [],
      total_request: 0,
    });
  });

  it("rejects bad values", () => {
    expect(() => parseSaveRequestInput({})).toThrow("Periode gajian tidak ditemukan.");
    expect(() => parseSaveRequestInput({ gajianId: G, pettycash: -5 })).toThrow(
      "Petty cash harus angka bulat dan tidak boleh minus.",
    );
    expect(() => parseSaveRequestInput({ gajianId: G, tambahan: "x" })).toThrow(
      "Daftar tambahan tidak valid.",
    );
  });
});

describe("kancing HPP sync", () => {
  it("keeps one candidate per kode with kancing above 0", () => {
    expect(
      parseKancingCandidates({
        items: [
          { kode_produk: "D-01", kancing_per_pcs: 6 },
          { kode_produk: "D-01", kancing_per_pcs: 8 },
          { kode_produk: "D-02", kancing_per_pcs: 0 },
          { kode_produk: "", kancing_per_pcs: 4 },
          { kode_produk: "D-03", kancing_per_pcs: "5" },
        ],
      }),
    ).toEqual([
      { kode_produk: "D-01", kancing: 6 },
      { kode_produk: "D-03", kancing: 5 },
    ]);
    expect(parseKancingCandidates({})).toEqual([]);
    expect(() => parseKancingCandidates({ items: "x" })).toThrow(
      "Daftar item finishing tidak valid.",
    );
  });

  it("only updates templates that exist and have no kancing yet", () => {
    const candidates = [
      { kode_produk: "D-01", kancing: 6 },
      { kode_produk: "D-02", kancing: 4 },
      { kode_produk: "D-03", kancing: 2 },
    ];
    const templates = [
      { kode_produk: "D-01", kancing_qty: 0 },
      { kode_produk: "D-02", kancing_qty: 8 },
    ];
    expect(pickKancingUpdates(candidates, templates)).toEqual([
      { kode_produk: "D-01", kancing: 6 },
    ]);
  });
});

describe("dbError", () => {
  it("turns database codes into plain messages", () => {
    expect(dbError({ code: "23505" }).message).toBe("Data yang sama sudah ada.");
    expect(dbError({ code: "23503" }).message).toBe("Data ini masih dipakai di catatan lain.");
    expect(dbError({ code: "42501" }).message).toContain("tidak punya izin");
    expect(dbError({ code: "XX000", message: "boom" }).message).toContain("boom");
  });
});

describe("read queries", () => {
  it("picks the list select per team, including jahit", () => {
    expect(listQueryFor({ team: "jahit", gajianId: G })).toEqual({
      table: "gaji_jahit",
      select: "*, karyawan(nama)",
      gajianId: G,
    });
    expect(listQueryFor({ team: "cmt", gajianId: G }).select).toBe("*");
    expect(() => listQueryFor({ team: "finishing", gajianId: G })).toThrow(
      "Jenis tim tidak dikenal.",
    );
    expect(() => listQueryFor({ team: "qc" })).toThrow("Periode gajian tidak ditemukan.");
  });

  it("picks the rincian select per team", () => {
    const q = rincianQueryFor({ team: "potong", gajianId: G });
    expect(q.table).toBe("gaji_potong");
    expect(q.select).toContain("karyawan(nama, no_rekening, nama_bank, tim)");
    expect(q.select).toContain("tarif_potongan");
    expect(rincianQueryFor({ team: "finishing", gajianId: G }).select).toContain("items");
    expect(() => rincianQueryFor({ team: "cmt", gajianId: G })).toThrow("Jenis tim tidak dikenal.");
  });

  it("reads ids and kodes", () => {
    expect(parseGajianId({ gajianId: G })).toBe(G);
    expect(() => parseGajianId({})).toThrow("Periode gajian tidak ditemukan.");
    expect(parseKodes({ kodes: ["D-01", "D-02", "D-01"] })).toEqual(["D-01", "D-02"]);
    expect(parseKodes({})).toEqual([]);
    expect(() => parseKodes({ kodes: ["", 1] })).toThrow("Daftar kode produk tidak valid.");
    expect(parseOptionalKode({ kode: "D-01" })).toBe("D-01");
    expect(parseOptionalKode({})).toBeNull();
    expect(() => parseOptionalKode({ kode: 5 })).toThrow("Kode produk tidak valid.");
  });

  it("reads intake checks", () => {
    expect(
      parseIntakeChecks({
        gajianFinishingId: R,
        rows: [{ cardId: K, kode: "D-01", size: "Midi", warna: "HITAM" }, { kode: "D-02" }],
      }),
    ).toEqual({
      gajianFinishingId: R,
      rows: [
        { cardId: K, cmtKirimId: null, kode: "D-01", size: "Midi", warna: "HITAM" },
        { cardId: null, cmtKirimId: null, kode: "D-02", size: "", warna: "" },
      ],
    });
    expect(parseIntakeChecks({}).rows).toEqual([]);
    expect(() => parseIntakeChecks({ rows: "x" })).toThrow("Daftar stok masuk tidak valid.");
    expect(() => parseIntakeChecks({ rows: [{ cardId: "x" }] })).toThrow(
      "Kartu jahit tidak ditemukan.",
    );
  });

  it("sums upah and collects unique karyawan ids", () => {
    expect(sumUpah([{ total_upah: 1000 }, { total_upah: null }, { total_upah: 500 }])).toBe(1500);
    expect(sumUpah(null)).toBe(0);
    expect(
      uniqueKaryawanIds([
        [{ karyawan_id: "k1" }, { karyawan_id: null }],
        [{ karyawan_id: "k1" }],
        null,
      ]),
    ).toEqual(["k1"]);
  });
});

describe("currentCards", () => {
  const batch = (id: string, sizes: Record<string, Record<string, number>>) => ({
    id,
    sizes: Object.entries(sizes).map(([size, colors]) => ({
      size,
      warna: Object.entries(colors).map(([warna, qty]) => ({ warna, qty })),
    })),
  });
  const card = (id: string, size: string, warna: string, qty: number, more = {}) => ({
    id,
    batch_id: "b1",
    size,
    warna,
    qty,
    ...more,
  });
  const inStock = { stok_masuk_log: [{ id: "l" }] };
  const names = (cards: { id: string; size: string; warna: string }[]) =>
    cards.map((c) => `${c.id} ${c.size} ${c.warna}`);

  it("leaves out a second card for a size the batch no longer has", () => {
    const cards = [card("old", "Midi", "PINK", 8), card("new", "Midi Jumbo", "PINK", 8)];
    expect(names(currentCards(cards, [batch("b1", { "Midi Jumbo": { PINK: 8 } })]))).toEqual([
      "new Midi Jumbo PINK",
    ]);
  });

  it("counts pieces once when the old card already went into stock", () => {
    const cards = [card("old", "Midi Jumbo", "PINK", 10, inStock), card("new", "Midi", "PINK", 10)];
    expect(currentCards(cards, [batch("b1", { Midi: { PINK: 10 } })])).toEqual([]);
  });

  it("lets a finished card stand for its pieces under the batch's new size or color", () => {
    const cards = [card("a", "Midi Jumbo", "PINK", 10), card("b", "Midi", "KREM", 9)];
    expect(names(currentCards(cards, [batch("b1", { Midi: { PINK: 10, HIJAU: 9 } })]))).toEqual([
      "a Midi PINK",
      "b Midi HIJAU",
    ]);
  });

  it("does not let an old card stand for pieces that are at a vendor", () => {
    const cards = [
      card("old", "Gamis", "PINK", 10),
      card("vendor", "Midi", "PINK", 10, { cmt_jahit_kirim_id: "k" }),
    ];
    expect(names(currentCards(cards, [batch("b1", { Midi: { PINK: 10 } })]))).toEqual([
      "vendor Midi PINK",
    ]);
  });

  it("keeps the cards of a batch without sizes and of an unknown batch, and never mixes batches", () => {
    const cards = [
      card("a", "Midi", "PINK", 1),
      card("b", "Midi", "PINK", 1, { batch_id: "b2" }),
      card("c", "Gamis", "PINK", 1, { batch_id: "b3" }),
    ];
    const batches = [{ id: "b1", sizes: null }, batch("b3", { Midi: { ABU: 4 } })];
    expect(currentCards(cards, batches).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("adds up what was cut", () => {
    const batches = [
      batch("b1", { Midi: { PINK: 10, ABU: 0 } }),
      batch("b2", { Gamis: { ABU: 4 } }),
    ];
    expect(cutTotal(batches)).toBe(14);
    expect(cutTotal([{ id: "b1", sizes: null }])).toBe(0);
  });
});

describe("addCounts", () => {
  it("adds sent pieces to the sold ones per color, and ignores negative totals", () => {
    expect(
      addCounts(
        { A: { Midi: { PINK: 3, ABU: -1 } } },
        { A: { Midi: { PINK: 2 } }, B: { Gamis: { _: 1 } } },
      ),
    ).toEqual({ A: { Midi: { PINK: 5, ABU: 0 } }, B: { Gamis: { _: 1 } } });
    expect(addCounts(null, undefined)).toEqual({});
  });
});

describe("finishedTotal", () => {
  it("adds up one code over all weeks", () => {
    const rows = [
      {
        items: [
          { kode_produk: "A", jumlah: "10" },
          { kode_produk: "B", jumlah: 4 },
        ],
      },
      { items: null },
      { items: [{ kode_produk: "A", jumlah: 5 }] },
    ];
    expect(finishedTotal(rows, "A")).toBe(15);
  });
});

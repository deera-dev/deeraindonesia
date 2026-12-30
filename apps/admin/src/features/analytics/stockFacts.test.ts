import { describe, expect, it } from "vitest";
import { sale as packSale, sources as packSources, stock } from "../ngorder-pack/testData";
import { countStates, type StockProduct, stockFacts } from "./stockFacts";
import type { StockSale, StockSources } from "./stockSchema";

const NOW = new Date("2026-12-30T12:00:00");
const product = (kode: string, over: Partial<StockProduct> = {}): StockProduct => ({
  kode,
  created_at: "2026-05-01T00:00:00Z",
  ...over,
});
const sold = (kode: string, qty: number, date: string, location = "cideng", type = "sale") =>
  ({ ...packSale(kode, qty, date, type), location }) as StockSale;
const sourcesOf = (
  rows: ReturnType<typeof stock>,
  sales: StockSale[] = [],
  over: Partial<StockSources> = {},
): StockSources => ({
  pack: packSources({ gudang: rows }),
  sales,
  notYetAt: { "D-99-LAIN": ["cideng"] },
  arrived: [],
  plans: [],
  ...over,
});
const one = (...args: Parameters<typeof stockFacts>) => stockFacts(...args)[0]!;

describe("stockFacts", () => {
  it("barang yang baru dibuat bukan barang mati, walau belum pernah laku", () => {
    const rows = stock("D-1", { HITAM: 20 }, { cideng: 10 });
    const f = one(sourcesOf(rows), [product("D-1", { created_at: "2026-12-10T00:00:00Z" })], {
      now: NOW,
    });
    expect(f.state).toBe("new");
    expect(f.idleDays).toBeNull();
  });

  it("30 hari nggak laku jadi idle, laku kemarin tidak", () => {
    const rows = [...stock("D-1", { HITAM: 60 }), ...stock("D-2", { HITAM: 60 })];
    const sales = [sold("D-1", 30, "2026-11-30"), sold("D-2", 30, "2026-12-29")];
    const facts = stockFacts(sourcesOf(rows, sales), [product("D-1"), product("D-2")], {
      now: NOW,
    });
    expect(facts.map((f) => [f.kode, f.state, f.idleDays])).toEqual([
      ["D-1", "idle", 30],
      ["D-2", "moving", 1],
    ]);
  });

  it("penjualan lebih dari 90 hari lalu tetap dipakai buat tanggal terakhir laku", () => {
    const f = one(
      sourcesOf(stock("D-1", { HITAM: 20 }), [sold("D-1", 5, "2026-06-13")]),
      [product("D-1")],
      { now: NOW },
    );
    expect(f).toMatchObject({ state: "idle", idleDays: 200, sold90: 0 });
  });

  it("sisa lebih dari setengah tahun jualan disebut pelan", () => {
    const f = one(
      sourcesOf(stock("D-1", { HITAM: 100 }), [sold("D-1", 9, "2026-12-20")]),
      [product("D-1")],
      { now: NOW },
    );
    expect(f.state).toBe("slow");
  });

  it("hampir habis dihitung dari kecepatan laku sejak barangnya ada, dan retur dikurangi", () => {
    const f = one(
      sourcesOf(stock("D-1", { HITAM: 20 }), [
        sold("D-1", 70, "2026-12-20"),
        sold("D-1", 10, "2026-12-21", "cideng", "retur"),
      ]),
      [product("D-1", { created_at: "2026-11-30T12:00:00" })],
      { now: NOW },
    );
    expect(f).toMatchObject({ sold90: 60, perDay: 2, state: "nearlyGone" });
  });

  it("stok yang dibawa ngorder bikin kode belum hampir habis", () => {
    const rows = stock("D-1", { HITAM: 3 });
    const base = sourcesOf(rows, [sold("D-1", 3, "2026-12-20")]);
    const carried = stock("D-1", { HITAM: 0 }, { ngorder: 30 });
    expect(one(base, [product("D-1")], { now: NOW }).state).toBe("nearlyGone");
    const out = { ...base, pack: { ...base.pack, carried } };
    expect(one(out, [product("D-1")], { now: NOW }).state).not.toBe("nearlyGone");
  });

  it("belum pernah keluar Gudang dipisah dari yang nggak laku", () => {
    const rows = stock("D-1", { HITAM: 20 });
    const never = sourcesOf(rows, [], { notYetAt: { "D-1": ["cideng", "tegalgubug"] } });
    expect(one(never, [product("D-1")], { now: NOW }).state).toBe("untried");
    const cameBack = sourcesOf(rows, [], { notYetAt: { "D-1": ["tegalgubug"] } });
    expect(one(cameBack, [product("D-1")], { now: NOW }).state).toBe("idle");
  });

  it("kode sold out permanen nggak dihitung", () => {
    const rows = stock("D-1", { HITAM: 20 });
    const gone = [product("D-1", { discontinued: true })];
    expect(stockFacts(sourcesOf(rows), gone, { now: NOW })).toEqual([]);
    expect(stockFacts(sourcesOf(rows), gone, { now: NOW, withDiscontinued: true })).toHaveLength(1);
  });

  it("satu pasar cuma lihat stok dan penjualan di pasar itu", () => {
    const rows = stock("D-1", { HITAM: 50 }, { cideng: 12, tegalgubug: 8 });
    const sales = [sold("D-1", 40, "2026-12-25", "tegalgubug")];
    const at = (location: string) =>
      one(sourcesOf(rows, sales), [product("D-1")], { now: NOW, location });
    expect(at("cideng")).toMatchObject({ left: 12, sold90: 0, state: "idle" });
    expect(at("tegalgubug")).toMatchObject({ left: 8, sold90: 40 });
    expect(at("gudang")).toMatchObject({ left: 50, sold90: 40, state: "moving" });
  });

  it("countStates menghitung tiap kode sekali", () => {
    const rows = [...stock("D-1", { HITAM: 20 }), ...stock("D-2", { HITAM: 0 })];
    const facts = stockFacts(sourcesOf(rows), [product("D-1"), product("D-2")], { now: NOW });
    expect(countStates(facts)).toEqual({
      gone: 1,
      untried: 0,
      nearlyGone: 0,
      new: 0,
      idle: 1,
      slow: 0,
      moving: 0,
    });
  });
});

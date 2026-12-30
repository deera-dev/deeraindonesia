import { describe, expect, it } from "vitest";
import type { SoldRow } from "../ngorder-pack/schema";
import {
  sale as packSale,
  sources as packSources,
  stock,
  transfer,
} from "../ngorder-pack/testData";
import type { StockProduct } from "./stockFacts";
import { soldAtLoss, stockPlan } from "./stockPlan";
import type { StockSale, StockSources } from "./stockSchema";

const NOW = new Date("2026-12-30T12:00:00");
const TARGETS = { cideng: 2, tegalgubug: 3 };
const product = (kode: string, over: Partial<StockProduct> = {}): StockProduct => ({
  kode,
  warna: ["HITAM"],
  created_at: "2026-05-01T00:00:00Z",
  ...over,
});
const sold = (kode: string, qty: number, date: string, location = "cideng") =>
  ({ ...packSale(kode, qty, date), location }) as StockSale;

function sourcesOf(
  rows: ReturnType<typeof stock>,
  sales: StockSale[] = [],
  { pack, ...over }: Partial<Omit<StockSources, "pack">> & { pack?: object } = {},
): StockSources {
  return {
    pack: packSources({ gudang: rows, sales: sales as SoldRow[], ...pack }),
    sales,
    notYetAt: { "D-99-LAIN": ["cideng"] },
    arrived: [],
    plans: [],
    ...over,
  };
}
const planOf = (sources: StockSources, products: StockProduct[]) =>
  stockPlan(sources, products, TARGETS, NOW);
const kodes = (list: { kode: string }[]) => list.map((c) => c.kode);

describe("stockPlan", () => {
  it("numpuk di Gudang dan pelan masuk daftar ngorder, sekali saja", () => {
    const plan = planOf(sourcesOf(stock("D-1", { HITAM: 40 }), [sold("D-1", 2, "2026-10-20")]), [
      product("D-1"),
    ]);
    expect(kodes(plan.toNgorder)).toEqual(["D-1"]);
    expect(plan.toDiscount).toEqual([]);
    expect(plan.toMarket).toEqual([]);
  });

  it("diam di satu pasar tapi laku di pasar lain disuruh pindah", () => {
    const rows = stock("D-1", { HITAM: 0 }, { cideng: 12, tegalgubug: 4 });
    const plan = planOf(sourcesOf(rows, [sold("D-1", 20, "2026-12-25", "tegalgubug")]), [
      product("D-1"),
    ]);
    expect(plan.toMove).toMatchObject([{ from: "cideng", to: "tegalgubug" }]);
    expect(kodes(plan.toMove[0]!.codes)).toEqual(["D-1"]);
  });

  it("barang yang baru datang atau lagi mau keluar dari pasar itu nggak disuruh pindah", () => {
    const rows = stock("D-1", { HITAM: 0 }, { cideng: 12, tegalgubug: 4 });
    const sales = [sold("D-1", 20, "2026-12-25", "tegalgubug")];
    const items = [{ kode: "D-1", size: "Midi", warna: "HITAM", qty: 12 }];
    const arrived = [transfer(items, { to_location: "cideng", status: "approved" })];
    const pending = [transfer(items, { from_location: "cideng", to_location: "tegalgubug" })];
    expect(planOf(sourcesOf(rows, sales, { arrived }), [product("D-1")]).toMove).toEqual([]);
    expect(planOf(sourcesOf(rows, sales, { pack: { pending } }), [product("D-1")]).toMove).toEqual(
      [],
    );
  });

  it("nggak laku di mana-mana disuruh diskon, yang paling lama duluan", () => {
    const rows = [
      ...stock("D-1", { HITAM: 0 }, { cideng: 10 }),
      ...stock("D-2", { HITAM: 0 }, { cideng: 10 }),
      ...stock("D-3", { HITAM: 0 }, { cideng: 10 }),
    ];
    const sales = [sold("D-1", 9, "2026-11-20"), sold("D-2", 9, "2026-08-01")];
    const plan = planOf(
      sourcesOf(rows, sales),
      ["D-1", "D-2", "D-3"].map((k) => product(k)),
    );
    expect(kodes(plan.toDiscount)).toEqual(["D-3", "D-2", "D-1"]);
  });

  it("numpuk di Gudang dibawa ke pasar tempat paling laku, asal di sana masih kurang", () => {
    const rows = [
      ...stock("D-1", { HITAM: 30 }, { tegalgubug: 1 }),
      ...stock("D-2", { HITAM: 30 }, { tegalgubug: 9 }),
    ];
    const sales = ["D-1", "D-2"].flatMap((k) => [
      sold(k, 30, "2026-12-25", "tegalgubug"),
      sold(k, 5, "2026-12-24"),
    ]);
    const plan = planOf(sourcesOf(rows, sales), [product("D-1"), product("D-2")]);
    expect(plan.toMarket).toEqual([
      { market: "tegalgubug", codes: [{ kode: "D-1", pcs: 30, isUntried: false }] },
    ]);
  });

  it("belum pernah keluar Gudang dibawa ke Cideng dulu", () => {
    const plan = planOf(
      sourcesOf(stock("D-1", { HITAM: 20 }), [], {
        notYetAt: { "D-1": ["cideng", "tegalgubug"] },
      }),
      [product("D-1")],
    );
    expect(plan.toMarket).toEqual([
      { market: "cideng", codes: [{ kode: "D-1", pcs: 20, isUntried: true }] },
    ]);
  });

  describe("model yang bisa dibikin lagi", () => {
    const rows = [
      ...stock("D-1", { HITAM: 2 }),
      ...stock("D-2", { HITAM: 0 }),
      ...stock("D-3", { HITAM: 2 }),
    ];
    const sales = [
      sold("D-1", 90, "2026-12-20"),
      sold("D-2", 90, "2026-12-20"),
      sold("D-3", 3, "2026-12-20"),
      ...["D-4", "D-5", "D-6", "D-7", "D-8"].map((k) => sold(k, 5, "2026-12-20")),
    ];
    const products = ["D-1", "D-2", "D-3", "D-4", "D-5", "D-6", "D-7", "D-8"].map((k) =>
      product(k, { discontinued: k === "D-2" }),
    );

    it("cuma yang laris dan mau habis, termasuk yang udah ditandai sold out", () => {
      expect(kodes(planOf(sourcesOf(rows, sales), products).toRemake)).toEqual(["D-1", "D-2"]);
    });

    it("yang udah direncanain nggak ditawarin lagi, kecuali rencananya ditolak", () => {
      const plans = [
        { status: "planning" as const, repeat_dari_kode: "D-1" },
        { status: "rejected" as const, repeat_dari_kode: "D-2" },
      ];
      expect(kodes(planOf(sourcesOf(rows, sales, { plans }), products).toRemake)).toEqual(["D-2"]);
    });
  });
});

describe("soldAtLoss", () => {
  const priced = (over: Partial<SoldRow>, harga = 100_000, hpp = 90_000): SoldRow => ({
    date: "2026-12-20",
    type: "sale",
    items: [{ kode: "D-1", size: "Midi", qty: 10, harga, hpp }],
    ...over,
  });
  const lossOf = (sales: SoldRow[], products = [product("D-1")]) =>
    soldAtLoss(sourcesOf([], [], { pack: { sales } }), products, () => true, NOW);

  it("diskon nota ikut dihitung", () => {
    expect(lossOf([priced({})])).toEqual([]);
    expect(lossOf([priced({ discount: 200_000 })])).toEqual([
      { kode: "D-1", qty: 10, price: 80_000, cost: 90_000 },
    ]);
  });

  it("retur nggak bikin kode kelihatan rugi", () => {
    const retur = priced({ type: "retur" });
    expect(lossOf([priced({ discount: 50_000 }), retur])).toEqual([]);
  });

  it("HPP yang udah dibenerin dipakai, bukan HPP lama di nota", () => {
    expect(lossOf([priced({}, 100_000, 120_000)], [product("D-1", { hpp: 85_000 })])).toEqual([]);
    expect(lossOf([priced({}, 100_000, 0)], [product("D-1", { hpp: 110_000 })])).toHaveLength(1);
  });

  it("cuma penjualan 30 hari terakhir", () => {
    expect(lossOf([priced({ date: "2026-11-20" }, 50_000)])).toEqual([]);
  });
});

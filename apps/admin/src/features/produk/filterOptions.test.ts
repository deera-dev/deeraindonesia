import { describe, expect, it } from "vitest";
import { activePills, clearPill, quickChips, quickPatch, quickValue } from "./filterOptions";
import { DEFAULT_PRODUCT_FILTER, useProductFilterStore } from "./store";

const F = DEFAULT_PRODUCT_FILTER;

describe("chip harian", () => {
  it("hanya lencana yang sedang dipakai produk yang tampil", () => {
    expect(quickChips({ "D-1": "terbaru", "D-2": "terlaris" }).map((c) => c.label)).toEqual([
      "Ada stok",
      "Habis",
      "Belum ke Cideng",
      "Belum ke Tegalgubug",
      "Istimewa",
      "Terlaris",
      "Terbaru",
    ]);
  });

  it("setiap chip menyalakan tepat satu saringan dan terbaca kembali sebagai chip itu", () => {
    for (const { value } of quickChips({ "D-1": "terlaris" })) {
      const { patch, badge } = quickPatch(value);
      expect(quickValue({ ...F, ...patch }, badge)).toBe(value);
      expect(activePills({ ...F, ...patch }, badge)).toEqual([]);
    }
    expect(quickPatch(null)).toEqual({
      patch: { stokStatus: "semua", belumKePasar: "semua" },
      badge: null,
    });
  });

  it("dua saringan sekaligus tidak disembunyikan: jadi label, bukan chip", () => {
    const f = { ...F, stokStatus: "ada", belumKePasar: "cideng" };
    expect(quickValue(f, null)).toBeNull();
    expect(activePills(f, "terlaris").map((p) => p.label)).toEqual([
      "Ada stok",
      "Belum ke Cideng",
      "Terlaris",
    ]);
  });
});

describe("label filter aktif", () => {
  it("setiap isian filter punya label, dan menghapus semua label kembali ke awal", () => {
    const f = {
      size: "Midi",
      warna: "HITAM",
      stokStatus: "ada",
      lokasi: "gudang",
      hargaMin: "100000",
      hargaMax: "200000",
      hppMin: "",
      hppMax: "90000",
      belumKePasar: "tegalgubug",
      foto: "kolase",
      sort: "stok-sedikit",
      statusProduk: "semua",
    };
    const pills = activePills(f, null);
    expect(pills.map((p) => p.label)).toEqual([
      "Ada stok",
      "Belum ke Tegalgubug",
      "Midi",
      "Hitam",
      "Ada di Gudang",
      "Termasuk sold out",
      "Ada kolase",
      "Harga 100.000 sampai 200.000",
      "HPP sampai 90.000",
      "Stok paling sedikit",
    ]);
    const cleared = pills.reduce((acc, p) => ({ ...acc, ...clearPill(p.key) }), f);
    expect(cleared).toEqual(F);
  });

  it("patchApplied mengubah filter terpakai tanpa membuka jendela", () => {
    useProductFilterStore.getState().resetAll();
    useProductFilterStore.getState().patchApplied({ stokStatus: "habis" });
    const s = useProductFilterStore.getState();
    expect(s.applied).toEqual({ ...F, stokStatus: "habis" });
    expect(s.draft).toEqual(s.applied);
    expect(s.isModalOpen).toBe(false);
    s.resetAll();
  });
});

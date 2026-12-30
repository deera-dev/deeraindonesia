import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/salesUtils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("../../shared/lib/salesUtils");
  return {
    ...actual,
    getStokWarna: vi.fn((product, size, warna, loc) => {
      return product.stokByWarna?.[size]?.[warna]?.[loc] ?? 5;
    }),
  };
});
vi.mock("../penjualan", () => ({
  isSaleSynced: vi.fn().mockResolvedValue(true),
  isSaleUnchanged: vi.fn().mockResolvedValue(true),
  newClientRef: vi.fn(() => "ref-exchange"),
  useCreateSale: vi.fn(() => vi.fn().mockResolvedValue(1)),
  useCreateRetur: vi.fn(() => vi.fn().mockResolvedValue(2)),
}));
vi.mock("../pelanggan", () => ({
  searchPelanggan: vi.fn().mockResolvedValue([]),
  addPelangganOnPhone: vi.fn().mockResolvedValue({ id: "new-p1", nama: "BUDI" }),
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({ user: { email: "kasir@test.com" } })),
  displayName: vi.fn(() => "kasir@test.com"),
}));
vi.mock("../../shared/hooks/useTransactionNotification", () => ({
  useTransactionNotification: vi.fn(() => ({ notifyTransaction: vi.fn() })),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { addPelangganOnPhone, searchPelanggan } from "../pelanggan";
import { isSaleSynced, isSaleUnchanged, useCreateRetur, useCreateSale } from "../penjualan";
import { useCart, useCheckout, useKasirView } from "./hooks";
import { useKasirDraftStore } from "./store";

const p1 = {
  kode: "D-01",
  naam: "Gamis A",
  hpp: 80000,
  image: null,
  warna: ["HITAM", "MERAH"],
  variants: [{ size: "Midi", harga: 100000, ld: 110, pb: 130 }],
  stokByWarna: { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } } },
};
const p1NoWarna = {
  kode: "D-02",
  hpp: 70000,
  image: null,
  warna: [],
  variants: [{ size: "Midi", harga: 90000, ld: 110, pb: 130 }],
};
const p1Multi = {
  kode: "D-03",
  hpp: 60000,
  image: null,
  warna: ["HITAM"],
  variants: [{ size: "Midi", harga: 120000, ld: 110, pb: 130 }],
  stokByWarna: { Midi: { HITAM: { gudang: 4, cideng: 2, tegalgubug: 0 } } },
};
const p1MultiNoWarna = {
  kode: "D-04",
  hpp: 50000,
  image: null,
  warna: [],
  variants: [{ size: "Midi", harga: 95000, ld: 110, pb: 130 }],
  stokByWarna: { Midi: { _: { gudang: 4, cideng: 2, tegalgubug: 0 } } },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useCreateSale).mockReturnValue(vi.fn().mockResolvedValue(1));
  vi.mocked(useCreateRetur).mockReturnValue(vi.fn().mockResolvedValue(2));
  useKasirDraftStore.getState().resetDraft();
  localStorage.clear();
});

describe("useCart", () => {
  it("initializes with empty cart", () => {
    const { result } = renderHook(() => useCart("gudang"));
    expect(result.current.cart).toEqual([]);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.total).toBe(0);
  });

  it("initializes with gabungan off", () => {
    const { result } = renderHook(() => useCart("gudang"));
    expect(result.current.gabungan).toBe(false);
    expect(result.current.selectedBreakdown).toEqual({});
  });

  it("openWarnaPanel opens panel for product with warna", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    expect(result.current.warnaPanel).not.toBeNull();
    expect(result.current.warnaPanel!.product.kode).toBe("D-01");
  });

  it("openWarnaPanel directly adds simple item (no warna)", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0].kode).toBe("D-02");
    expect(result.current.cart[0].qty).toBe(1);
    expect(result.current.cart[0].breakdown).toEqual([{ location: "gudang", qty: 1 }]);
    expect(result.current.warnaPanel).toBeNull();
    expect(result.current.showCart).toBe(false);
  });

  it("closeWarnaPanel resets panel + selectedWarna + selectedBreakdown", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.closeWarnaPanel();
    });
    expect(result.current.warnaPanel).toBeNull();
    expect(result.current.selectedWarna).toEqual({});
    expect(result.current.selectedBreakdown).toEqual({});
  });

  it("confirmWarna adds colored items to cart, with breakdown pinned to active location when gabungan off", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.setSelectedWarna({ HITAM: 2, MERAH: 1 });
    });
    act(() => {
      result.current.confirmWarna();
    });
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0].warna).toEqual([
      { nama: "HITAM", qty: 2, breakdown: [{ location: "gudang", qty: 2 }] },
      { nama: "MERAH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
    ]);
    expect(result.current.totalItems).toBe(3);
    expect(result.current.warnaPanel).toBeNull();
    expect(result.current.showCart).toBe(false);
  });

  it("confirmWarna dari keranjang yang terbuka tetap di keranjang", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.setShowCart(true);
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.setSelectedWarna({ HITAM: 1 });
    });
    act(() => {
      result.current.confirmWarna();
    });
    expect(result.current.showCart).toBe(true);
  });

  it("confirmWarna does nothing if no warna selected", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.confirmWarna();
    });
    expect(result.current.cart).toHaveLength(0);
  });

  it("confirmWarna replaces existing entry for same key", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.setSelectedWarna({ HITAM: 2 });
    });
    act(() => {
      result.current.confirmWarna();
    });
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.setSelectedWarna({ HITAM: 1, MERAH: 1 });
    });
    act(() => {
      result.current.confirmWarna();
    });
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.totalItems).toBe(2);
  });

  it("selectFullSeri increments each warna by +1, caps at stok", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.selectFullSeri();
    });
    expect(result.current.selectedWarna["HITAM"]).toBe(1);
    expect(result.current.selectedWarna["MERAH"]).toBe(1);
  });

  it("updateQty increments simple item", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.updateQty("D-02-Midi", +1);
    });
    expect(result.current.cart[0].qty).toBe(2);
  });

  it("updateQty removes item when qty reaches 0", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.updateQty("D-02-Midi", -1);
    });
    expect(result.current.cart).toHaveLength(0);
  });

  it("setItemHarga updates price of specific item", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.setItemHarga("D-02-Midi", 80000);
    });
    expect(result.current.cart[0].harga).toBe(80000);
    expect(result.current.editingPrice).toBeNull();
  });

  it("removeItem removes specific item", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.removeItem("D-02-Midi");
    });
    expect(result.current.cart).toHaveLength(0);
  });

  it("resetCart clears everything", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.resetCart();
    });
    expect(result.current.cart).toHaveLength(0);
    expect(result.current.showCart).toBe(false);
    expect(result.current.showDiskon).toBe(false);
  });

  it("removeDiskon clears diskon state", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.setShowDiskon(true);
      result.current.setDiskonInput("10000");
    });
    act(() => {
      result.current.removeDiskon();
    });
    expect(result.current.showDiskon).toBe(false);
    expect(result.current.diskonInput).toBe("");
  });

  it("diskon computed as Rp when mode=rp", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.setShowDiskon(true);
      result.current.setDiskonInput("10000");
      result.current.setDiskonMode("rp");
    });
    expect(result.current.diskon).toBe(10000);
    expect(result.current.total).toBe(80000);
  });

  it("diskon computed as percent when mode=persen", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.setShowDiskon(true);
      result.current.setDiskonInput("10");
      result.current.setDiskonMode("persen");
    });
    expect(result.current.diskon).toBe(9000);
  });

  it.each(["101", "150", "15000"])(
    "percent discount %s never makes the total negative",
    (typed) => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]));
      act(() => {
        result.current.setShowDiskon(true);
        result.current.setDiskonMode("persen");
        result.current.setDiskonInput(typed);
      });
      expect(result.current.diskon).toBe(90000);
      expect(result.current.total).toBe(0);
    },
  );

  it("a saved draft with a percent discount above 100 opens with total 0, not negative", () => {
    useKasirDraftStore.setState({
      cart: [
        {
          key: "D-02-Midi",
          kode: "D-02",
          size: "Midi",
          harga: 90000,
          hpp: 70000,
          qty: 2,
          warna: null,
        },
      ],
      showDiskon: true,
      diskonMode: "persen",
      diskonInput: "150",
    });
    const { result } = renderHook(() => useCart("gudang"));
    expect(result.current.diskon).toBe(180000);
    expect(result.current.total).toBe(0);
  });

  it("diskon capped at subtotal in rp mode", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.setShowDiskon(true);
      result.current.setDiskonInput("999999");
      result.current.setDiskonMode("rp");
    });
    expect(result.current.diskon).toBe(90000);
    expect(result.current.total).toBe(0);
  });

  it("diskon=0 when showDiskon=false", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.setDiskonInput("5000");
    });
    expect(result.current.diskon).toBe(0);
  });

  it("getPayloadItems strips key and image", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    const payload = result.current.getPayloadItems();
    expect(payload[0]).not.toHaveProperty("key");
    expect(payload[0]).not.toHaveProperty("image");
    expect(payload[0]).toHaveProperty("kode");
    expect(payload[0]).toHaveProperty("size");
  });

  it("editWarnaItem opens panel prefilled with existing warna", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1, p1.variants[0]);
    });
    act(() => {
      result.current.setSelectedWarna({ HITAM: 2 });
    });
    act(() => {
      result.current.confirmWarna();
    });
    const item = result.current.cart[0];
    act(() => {
      result.current.editWarnaItem(item, [p1]);
    });
    expect(result.current.warnaPanel).not.toBeNull();
    expect(result.current.selectedWarna["HITAM"]).toBe(2);
  });

  it("editWarnaItem does nothing if product not found", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.editWarnaItem({ kode: "NONEXISTENT", size: "Midi", warna: [] } as never, []);
    });
    expect(result.current.warnaPanel).toBeNull();
  });

  it("opening simple item a second time increments qty", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    expect(result.current.cart[0].qty).toBe(2);
  });

  it("subtotal is sum of all items", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    expect(result.current.subtotal).toBe(180000);
  });

  describe("addSeri", () => {
    const twoSizes = {
      ...p1,
      variants: [
        { size: "Midi", harga: 100000 },
        { size: "Gamis", harga: 120000 },
      ],
      stokByWarna: {
        Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 1 } },
        Gamis: { HITAM: { gudang: 2 }, MERAH: { gudang: 0 } },
      },
    };
    const [midi, gamis] = twoSizes.variants;

    it("adds one of every color in stock, straight into the cart", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(twoSizes, midi!));
      expect(result.current.warnaPanel).toBeNull();
      expect(result.current.cart).toEqual([
        {
          key: "D-01-Midi",
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          hpp: 80000,
          qty: null,
          image: null,
          warna: [
            { nama: "HITAM", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
            { nama: "MERAH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
          ],
        },
      ]);
    });

    it("adds to the line already in the cart and keeps a changed price", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(twoSizes, gamis!));
      act(() => result.current.setItemHarga("D-01-Gamis", 90000));
      act(() => result.current.addSeri(twoSizes, gamis!));
      expect(result.current.cart).toHaveLength(1);
      expect(result.current.cart[0]!.harga).toBe(90000);
      expect(result.current.cart[0]!.warna!.map((w) => [w.nama, w.qty])).toEqual([["HITAM", 2]]);
    });

    it("opens the colors instead of adding an incomplete seri", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(twoSizes, midi!));
      const before = result.current.cart;
      act(() => result.current.addSeri(twoSizes, midi!));
      expect(result.current.cart).toBe(before);
      expect(result.current.warnaPanel).toMatchObject({ variant: midi });
      expect(result.current.selectedWarna).toEqual({ HITAM: 1, MERAH: 1 });
    });

    it("leaves a line above today's stock alone and opens the colors", () => {
      const { result } = renderHook(() => useCart("gudang"));
      const line = {
        key: "D-01-Midi",
        kode: "D-01",
        size: "Midi",
        harga: 100000,
        hpp: 0,
        qty: null,
        warna: [{ nama: "MERAH", qty: 4, breakdown: [{ location: "cideng", qty: 4 }] }],
      };
      act(() => useKasirDraftStore.getState().setCart([line]));
      act(() => result.current.addSeri(twoSizes, midi!));
      expect(result.current.cart).toEqual([line]);
      expect(result.current.warnaPanel).not.toBeNull();
    });

    it("removeSeri takes one seri out, then the whole line", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(twoSizes, gamis!));
      act(() => result.current.addSeri(twoSizes, gamis!));
      act(() => result.current.removeSeri(twoSizes, gamis!));
      expect(result.current.cart[0]!.warna!.map((w) => [w.nama, w.qty])).toEqual([["HITAM", 1]]);
      act(() => result.current.removeSeri(twoSizes, gamis!));
      expect(result.current.cart).toEqual([]);
    });

    it("removeSeri opens the colors when only loose pieces are in the cart", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.openWarnaPanel(twoSizes, midi!));
      act(() => result.current.setSelectedWarna({ HITAM: 2 }));
      act(() => result.current.confirmWarna());
      const before = result.current.cart;
      act(() => result.current.removeSeri(twoSizes, midi!));
      expect(result.current.cart).toBe(before);
      expect(result.current.warnaPanel).not.toBeNull();
    });

    it("takes from other locations when all locations are on", () => {
      const { result } = renderHook(() => useCart("tegalgubug"));
      act(() => result.current.setGabungan(true));
      act(() => result.current.addSeri(p1Multi, p1Multi.variants[0]!));
      expect(result.current.cart[0]!.warna).toEqual([
        { nama: "HITAM", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
      ]);
    });

    it("adds and removes one piece of a product without colors", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(p1NoWarna, p1NoWarna.variants[0]!));
      expect(result.current.cart[0]).toMatchObject({ kode: "D-02", qty: 1, warna: null });
      act(() => result.current.removeSeri(p1NoWarna, p1NoWarna.variants[0]!));
      expect(result.current.cart).toEqual([]);
    });
  });

  describe("one sheet for all sizes", () => {
    const product = {
      ...p1,
      variants: [
        { size: "Midi", harga: 100000 },
        { size: "Gamis", harga: 120000 },
      ],
      stokByWarna: {
        Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } },
        Gamis: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } },
      },
    };
    const [midi, gamis] = product.variants;

    it("keeps each size's choice and saves them together", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.openWarnaPanel(product, midi!));
      act(() => result.current.setSelectedWarna({ HITAM: 2 }));
      act(() => result.current.selectSize(gamis!));
      expect(result.current.selectedWarna).toEqual({});
      act(() => result.current.selectFullSeri());
      expect(result.current.panelQty).toEqual({ Midi: 2, Gamis: 2 });
      act(() => result.current.selectSize(midi!));
      expect(result.current.selectedWarna).toEqual({ HITAM: 2 });
      act(() => result.current.confirmWarna());
      expect(result.current.cart.map((i) => [i.key, i.harga, i.warna!.length])).toEqual([
        ["D-01-Midi", 100000, 1],
        ["D-01-Gamis", 120000, 2],
      ]);
      expect(result.current.warnaPanel).toBeNull();
    });

    it("leaves a size alone when only another one changed", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(product, midi!));
      act(() => result.current.setItemHarga("D-01-Midi", 95000));
      const midiLine = result.current.cart[0];
      act(() => result.current.openWarnaPanel(product, midi!));
      act(() => result.current.selectSize(gamis!));
      act(() => result.current.setSelectedWarna({ MERAH: 1 }));
      act(() => result.current.confirmWarna());
      expect(result.current.cart[0]).toBe(midiLine);
      expect(result.current.cart[1]!.key).toBe("D-01-Gamis");
    });

    it("takes a size out when its choice is emptied", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(product, midi!));
      act(() => result.current.openWarnaPanel(product, midi!));
      act(() => result.current.setSelectedWarna({}));
      act(() => result.current.confirmWarna());
      expect(result.current.cart).toEqual([]);
    });

    it("Kosongkan also empties the counts per location", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.setGabungan(true));
      act(() => result.current.openWarnaPanel(product, midi!));
      act(() => result.current.selectFullSeri());
      act(() => result.current.resetPanel());
      expect(result.current.selectedWarna).toEqual({});
      expect(result.current.selectedBreakdown).toEqual({});
    });

    it("removePanelItem removes only the open size", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => result.current.addSeri(product, midi!));
      act(() => result.current.addSeri(product, gamis!));
      act(() => result.current.openWarnaPanel(product, gamis!));
      act(() => result.current.removePanelItem());
      expect(result.current.cart.map((i) => i.key)).toEqual(["D-01-Midi"]);
      expect(result.current.warnaPanel).toBeNull();
    });
  });

  it("remembers the photo view on this phone", () => {
    const { result } = renderHook(() => useKasirView());
    expect(result.current.showPhotos).toBe(false);
    act(() => result.current.setShowPhotos(true));
    expect(JSON.parse(localStorage.getItem("pos_kasir_view_v1")!).state.showPhotos).toBe(true);
  });

  describe("mode gabungan", () => {
    it("toggleGabungan flips the flag", () => {
      const { result } = renderHook(() => useCart("gudang"));
      expect(result.current.gabungan).toBe(false);
      act(() => {
        result.current.toggleGabungan();
      });
      expect(result.current.gabungan).toBe(true);
      act(() => {
        result.current.toggleGabungan();
      });
      expect(result.current.gabungan).toBe(false);
    });

    it("selectFullSeri allocates +1 across locations (primary first), capped at combined stok", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1Multi, p1Multi.variants[0]);
      });
      act(() => {
        result.current.selectFullSeri();
      });
      expect(result.current.selectedWarna["HITAM"]).toBe(1);
      expect(result.current.selectedBreakdown["HITAM"]).toEqual({
        gudang: 1,
        cideng: 0,
        tegalgubug: 0,
      });
    });

    it("setWarnaLoc sets qty for a specific location and recomputes total", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1Multi, p1Multi.variants[0]);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "gudang", 4);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "cideng", 2);
      });
      expect(result.current.selectedBreakdown["HITAM"]).toEqual({ gudang: 4, cideng: 2 });
      expect(result.current.selectedWarna["HITAM"]).toBe(6);
    });

    it("setWarnaLoc clamps negative qty to 0", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1Multi, p1Multi.variants[0]);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "gudang", -3);
      });
      expect(result.current.selectedBreakdown["HITAM"]).toEqual({ gudang: 0 });
      expect(result.current.selectedWarna["HITAM"]).toBe(0);
    });

    it("confirmWarna attaches multi-location breakdown to cart item", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1Multi, p1Multi.variants[0]);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "gudang", 4);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "cideng", 2);
      });
      act(() => {
        result.current.confirmWarna();
      });
      expect(result.current.cart[0].warna).toEqual([
        {
          nama: "HITAM",
          qty: 6,
          breakdown: [
            { location: "gudang", qty: 4 },
            { location: "cideng", qty: 2 },
          ],
        },
      ]);
    });

    it("editWarnaItem prefills selectedBreakdown from cart item's breakdown", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1Multi, p1Multi.variants[0]);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "gudang", 4);
      });
      act(() => {
        result.current.setWarnaLoc("HITAM", "cideng", 2);
      });
      act(() => {
        result.current.confirmWarna();
      });
      const item = result.current.cart[0];
      act(() => {
        result.current.editWarnaItem(item, [p1Multi]);
      });
      expect(result.current.selectedBreakdown["HITAM"]).toEqual({ gudang: 4, cideng: 2 });
    });

    it("_addSimple (via openWarnaPanel, no-warna product) spills into other locations once primary is full", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      const item = result.current.cart[0];
      expect(item.qty).toBe(5);
      expect(item.breakdown).toEqual([
        { location: "gudang", qty: 4 },
        { location: "cideng", qty: 1 },
      ]);
    });

    it("updateQty with products param re-allocates across locations on increase", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.updateQty("D-04-Midi", 5, [p1MultiNoWarna]);
      });
      const item = result.current.cart[0];
      expect(item.qty).toBe(6);
      expect(item.breakdown).toEqual([
        { location: "gudang", qty: 4 },
        { location: "cideng", qty: 2 },
      ]);
    });

    it("updateQty without products param falls back to existing breakdown as the allocation cap", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.updateQty("D-04-Midi", 5);
      });
      const item = result.current.cart[0];
      expect(item.breakdown).toEqual([{ location: "gudang", qty: 1 }]);
    });

    it("updateQty decreasing removes non-primary locations first", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.setGabungan(true);
      });
      act(() => {
        result.current.openWarnaPanel(p1MultiNoWarna, p1MultiNoWarna.variants[0]);
      });
      act(() => {
        result.current.updateQty("D-04-Midi", 5, [p1MultiNoWarna]);
      });
      act(() => {
        result.current.updateQty("D-04-Midi", -1, [p1MultiNoWarna]);
      });
      const item = result.current.cart[0];
      expect(item.qty).toBe(5);
      expect(item.breakdown).toEqual([
        { location: "gudang", qty: 4 },
        { location: "cideng", qty: 1 },
      ]);
    });

    it("closing gabungan mode and reopening keeps non-gabungan flow unaffected (regression)", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.openWarnaPanel(p1, p1.variants[0]);
      });
      act(() => {
        result.current.setSelectedWarna({ HITAM: 2 });
      });
      act(() => {
        result.current.confirmWarna();
      });
      expect(result.current.cart[0].warna).toEqual([
        { nama: "HITAM", qty: 2, breakdown: [{ location: "gudang", qty: 2 }] },
      ]);
    });
  });

  describe("persistensi draft (cart & diskon lewat useKasirDraftStore)", () => {
    it("cart & diskon TETAP ada setelah hook di-unmount lalu di-mount ulang (simulasi pindah tab)", () => {
      const first = renderHook(() => useCart("gudang"));
      act(() => {
        first.result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
      });
      act(() => {
        first.result.current.setShowDiskon(true);
        first.result.current.setDiskonInput("5000");
      });
      expect(first.result.current.cart).toHaveLength(1);
      first.unmount();

      const second = renderHook(() => useCart("gudang"));
      expect(second.result.current.cart).toHaveLength(1);
      expect(second.result.current.cart[0].kode).toBe("D-02");
      expect(second.result.current.showDiskon).toBe(true);
      expect(second.result.current.diskonInput).toBe("5000");
    });

    it("draft dibaca kembali dari localStorage saat store baru dibuat (simulasi reload halaman)", async () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
      });
      await act(async () => {
        await Promise.resolve();
      });
      const persisted = JSON.parse(localStorage.getItem("pos_kasir_draft_v1") ?? "null");
      expect(persisted.state.cart).toHaveLength(1);
      expect(persisted.state.cart[0].kode).toBe("D-02");

      await act(async () => {
        await useKasirDraftStore.persist.rehydrate();
      });
      expect(useKasirDraftStore.getState().cart).toHaveLength(1);
      expect(useKasirDraftStore.getState().cart[0].kode).toBe("D-02");
    });

    it("resetCart() (setelah transaksi berhasil) membersihkan draft yang dipersist, bukan cuma state in-memory", async () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
      });
      act(() => {
        result.current.setShowDiskon(true);
        result.current.setDiskonInput("2000");
      });
      act(() => {
        result.current.resetCart();
      });
      expect(result.current.cart).toEqual([]);
      expect(result.current.showDiskon).toBe(false);
      expect(result.current.diskonInput).toBe("");
      await act(async () => {
        await useKasirDraftStore.persist.rehydrate();
      });
      expect(useKasirDraftStore.getState().cart).toEqual([]);
    });

    it("warnaPanel/selectedWarna/showCart (state transient) TIDAK ikut dipersist — wajar reset saat reload", () => {
      const { result } = renderHook(() => useCart("gudang"));
      act(() => {
        result.current.openWarnaPanel(p1, p1.variants[0]);
      });
      act(() => {
        result.current.setSelectedWarna({ HITAM: 2 });
      });
      expect(useKasirDraftStore.getState()).not.toHaveProperty("warnaPanel");
      expect(useKasirDraftStore.getState()).not.toHaveProperty("selectedWarna");
      expect(useKasirDraftStore.getState()).not.toHaveProperty("showCart");
    });
  });
});

describe("useCart — loadKeep (edit keep)", () => {
  const keep = {
    id: "k1",
    buyer_name: "BUDI",
    buyer_hp: "0812",
    pelanggan_id: "p1",
    discount: 15000,
  };
  const items = [
    {
      key: "D-02-Midi",
      kode: "D-02",
      size: "Midi",
      harga: 90000,
      qty: 2,
      warna: null,
      breakdown: [{ location: "gudang", qty: 2 }],
    },
  ];

  it("ganti cart dgn isi keep, set diskon Rp & editingKeep, buka panel pesanan", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.openWarnaPanel(p1NoWarna, p1NoWarna.variants[0]);
    });
    act(() => {
      result.current.loadKeep({ keep, items: items as never, gabungan: true });
    });
    expect(result.current.cart).toEqual(items);
    expect(result.current.showDiskon).toBe(true);
    expect(result.current.diskonInput).toBe("15000");
    expect(result.current.diskonMode).toBe("rp");
    expect(result.current.diskon).toBe(15000);
    expect(result.current.gabungan).toBe(true);
    expect(result.current.showCart).toBe(true);
    expect(result.current.editingKeep).toEqual({
      id: "k1",
      buyer_name: "BUDI",
      buyer_hp: "0812",
      pelanggan_id: "p1",
    });
  });

  it("a keep whose discount is above its subtotal opens with total 0, not negative", () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() =>
      result.current.loadKeep({
        keep: { id: "k9", discount: 135000, buyer_name: null, buyer_hp: null, pelanggan_id: null },
        items: [
          {
            key: "D-02-Midi",
            kode: "D-02",
            size: "Midi",
            harga: 90000,
            hpp: 70000,
            qty: 1,
            warna: null,
          },
        ],
      }),
    );
    expect(result.current.diskon).toBe(90000);
    expect(result.current.total).toBe(0);
  });

  it("editingKeep ikut dipersist & dibersihkan resetCart", async () => {
    const { result } = renderHook(() => useCart("gudang"));
    act(() => {
      result.current.loadKeep({ keep: { ...keep, discount: 0 }, items: items as never });
    });
    expect(result.current.showDiskon).toBe(false);
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      JSON.parse(localStorage.getItem("pos_kasir_draft_v1") ?? "null").state.editingKeep.id,
    ).toBe("k1");
    act(() => {
      result.current.resetCart();
    });
    expect(result.current.editingKeep).toBeNull();
  });
});

describe("useCheckout", () => {
  function buildCart({ items = [], total = 0, diskon = 0, subtotal = total } = {}) {
    return {
      cart: items,
      total,
      diskon,
      subtotal,
      getPayloadItems: () => items,
      resetCart: vi.fn(),
    };
  }

  it("returns {bayar, saving}", () => {
    const cart = buildCart();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    expect(typeof result.current.bayar).toBe("function");
    expect(result.current.saving).toBe(false);
  });

  it("bayar returns null if cart is empty", async () => {
    const cart = buildCart();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    let res;
    await act(async () => {
      res = await result.current.bayar();
    });
    expect(res).toBeNull();
  });

  it("bayar calls createSale and returns struk", async () => {
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1, warna: null };
    const cart = buildCart({ items: [mockItem as never], total: 100000, diskon: 0 });
    const setPelangganId = vi.fn();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId,
      }),
    );
    let res;
    await act(async () => {
      res = await result.current.bayar();
    });
    expect(res).not.toBeNull();
    expect(res.total).toBe(100000);
    expect(res.type).toBe("sale");
    expect(cart.resetCart).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Transaksi Rp 100.000 berhasil dicatat!");
  });

  it("bayar tanpa internet memberi tahu transaksi tersimpan dan dikirim saat online", async () => {
    vi.mocked(isSaleSynced).mockResolvedValueOnce(false);
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1, warna: null };
    const cart = buildCart({ items: [mockItem as never], total: 100000, diskon: 0 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    await act(async () => {
      await result.current.bayar();
    });
    expect(toast.success).toHaveBeenCalledWith("Tersimpan, dikirim saat online.");
  });

  it("bayar auto-searches and resolves existing pelanggan", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p-existing", nama: "BUDI" }]);
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const setPelangganId = vi.fn();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "BUDI",
        buyerHp: "",
        pelangganId: null,
        setPelangganId,
      }),
    );
    await act(async () => {
      await result.current.bayar();
    });
    expect(setPelangganId).toHaveBeenCalledWith("p-existing");
    expect(addPelangganOnPhone).not.toHaveBeenCalled();
  });

  it("bayar creates new pelanggan when not found", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([]);
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const setPelangganId = vi.fn();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "WIDARI",
        buyerHp: "082",
        pelangganId: null,
        setPelangganId,
      }),
    );
    await act(async () => {
      await result.current.bayar();
    });
    expect(addPelangganOnPhone).toHaveBeenCalled();
    expect(setPelangganId).toHaveBeenCalledWith("new-p1");
  });

  it("bayar shows error toast when createSale throws", async () => {
    vi.mocked(useCreateSale).mockReturnValue(vi.fn().mockRejectedValue(new Error("network fail")));
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    let res;
    await act(async () => {
      res = await result.current.bayar();
    });
    expect(res).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Gagal mencatat transaksi"));
    expect(cart.resetCart).not.toHaveBeenCalled();
  });

  it("bayar still succeeds and shows a visible warning toast when auto-save pelanggan fails", async () => {
    vi.mocked(searchPelanggan).mockRejectedValue(new Error("network fail"));
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const setPelangganId = vi.fn();
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "HJ MIMI TEGAL",
        buyerHp: "",
        pelangganId: null,
        setPelangganId,
      }),
    );
    let res;
    await act(async () => {
      res = await result.current.bayar();
    });
    expect(res).not.toBeNull();
    expect(cart.resetCart).toHaveBeenCalled();
    expect(setPelangganId).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("HJ MIMI TEGAL"));
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining("belum tersimpan sebagai pelanggan"),
    );
  });

  it("bayar does not add pelanggan when pelangganId already set", async () => {
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "BUDI",
        buyerHp: "",
        pelangganId: "existing-id",
        setPelangganId: vi.fn(),
      }),
    );
    await act(async () => {
      await result.current.bayar();
    });
    expect(searchPelanggan).not.toHaveBeenCalled();
    expect(addPelangganOnPhone).not.toHaveBeenCalled();
  });

  it("saving is true during bayar and false after", async () => {
    let resolveSale;
    vi.mocked(useCreateSale).mockReturnValue(
      () =>
        new Promise((r) => {
          resolveSale = r;
        }),
    );
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    let done = false;
    act(() => {
      result.current.bayar().then(() => {
        done = true;
      });
    });
    expect(result.current.saving).toBe(true);
    await act(async () => {
      resolveSale(1);
    });
    expect(result.current.saving).toBe(false);
  });

  it("bayar ignores a second concurrent call while the first is still in-flight (double-tap guard)", async () => {
    let resolveSale;
    const createSaleMock = vi.fn(
      () =>
        new Promise((r) => {
          resolveSale = r;
        }),
    );
    vi.mocked(useCreateSale).mockReturnValue(createSaleMock as never);
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    let firstResult, secondResult;
    let firstPromise, secondPromise;
    act(() => {
      firstPromise = result.current.bayar().then((r) => {
        firstResult = r;
      });
      secondPromise = result.current.bayar().then((r) => {
        secondResult = r;
      });
    });
    await act(async () => {
      await secondPromise;
    });
    expect(secondResult).toBeNull();
    expect(createSaleMock).toHaveBeenCalledTimes(1);
    expect(cart.resetCart).not.toHaveBeenCalled();
    await act(async () => {
      resolveSale(1);
      await firstPromise;
    });
    expect(firstResult).not.toBeNull();
    expect(result.current.saving).toBe(false);
  });

  it("bayar accepts a new call again after a previous bayar finished", async () => {
    const mockItem = { kode: "D-01", size: "Midi", harga: 100000, qty: 1 };
    const cart = buildCart({ items: [mockItem as never], total: 100000 });
    const { result } = renderHook(() =>
      useCheckout({
        cart: cart as never,
        location: "gudang",
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        setPelangganId: vi.fn(),
      }),
    );
    let res1, res2;
    await act(async () => {
      res1 = await result.current.bayar();
    });
    await act(async () => {
      res2 = await result.current.bayar();
    });
    expect(res1).not.toBeNull();
    expect(res2).not.toBeNull();
  });

  describe("exchange (Tukar Tambah)", () => {
    function buildExchange(overrides = {}) {
      return {
        originalSale: { id: "s1", buyer_name: "SITI", location: "gudang" },
        items: [{ kode: "D-01", size: "Midi", harga: 200000, qty: 1 }],
        total: 200000,
        ...overrides,
      };
    }

    it("bayar dgn exchange memanggil createRetur SEBELUM createSale", async () => {
      const callOrder: string[] = [];
      vi.mocked(useCreateRetur).mockReturnValue(
        vi.fn(async () => {
          callOrder.push("retur");
          return 2;
        }),
      );
      vi.mocked(useCreateSale).mockReturnValue(
        vi.fn(async () => {
          callOrder.push("sale");
          return 1;
        }),
      );
      const mockItem = { kode: "D-05", size: "Gamis", harga: 210000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 210000, subtotal: 210000 });
      const exchange = buildExchange();
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: exchange as never,
        }),
      );
      await act(async () => {
        await result.current.bayar();
      });
      expect(callOrder).toEqual(["retur", "sale"]);
    });

    it("bayar dgn exchange mengembalikan struk gabungan type=tukar_tambah dgn total bersih", async () => {
      const mockItem = { kode: "D-05", size: "Gamis", harga: 210000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 210000, subtotal: 210000 });
      const exchange = buildExchange({ total: 200000 });
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: exchange as never,
        }),
      );
      let res;
      await act(async () => {
        res = await result.current.bayar();
      });
      expect(res.type).toBe("tukar_tambah");
      expect(res.saleSubtotal).toBe(210000);
      expect(res.returTotal).toBe(200000);
      expect(res.total).toBe(10000);
      expect(res.items).toEqual([
        { ...mockItem, isRetur: false },
        { ...exchange.items[0], isRetur: true },
      ]);
    });

    it("bayar dgn exchange memanggil onExchangeApplied setelah sukses", async () => {
      const mockItem = { kode: "D-05", size: "Gamis", harga: 210000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 210000 });
      const onExchangeApplied = vi.fn();
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: buildExchange() as never,
          onExchangeApplied,
        }),
      );
      await act(async () => {
        await result.current.bayar();
      });
      expect(onExchangeApplied).toHaveBeenCalled();
    });

    it("net total bisa negatif (retur > beli baru) — toast pakai pesan kembalian, bukan angka minus", async () => {
      const mockItem = { kode: "D-05", size: "Gamis", harga: 50000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 50000, subtotal: 50000 });
      const exchange = buildExchange({ total: 200000 });
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: exchange as never,
        }),
      );
      let res;
      await act(async () => {
        res = await result.current.bayar();
      });
      expect(res.total).toBe(-150000);
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("kembalikan Rp 150.000"));
    });

    it("stops before recording anything when the original sale was changed or deleted", async () => {
      vi.mocked(isSaleUnchanged).mockResolvedValueOnce(false);
      const createSale = vi.fn();
      const createRetur = vi.fn();
      vi.mocked(useCreateSale).mockReturnValue(createSale);
      vi.mocked(useCreateRetur).mockReturnValue(createRetur);
      const cart = buildCart({
        items: [{ kode: "D-05", size: "Gamis", harga: 210000, qty: 1 } as never],
        total: 210000,
      });
      const onExchangeApplied = vi.fn();
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: buildExchange() as never,
          onExchangeApplied,
        }),
      );
      let res;
      await act(async () => {
        res = await result.current.bayar();
      });
      expect(res).toBeNull();
      expect(createRetur).not.toHaveBeenCalled();
      expect(createSale).not.toHaveBeenCalled();
      expect(cart.resetCart).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("sudah diubah atau dihapus"),
      );
      expect(result.current.saving).toBe(false);
    });

    it("createRetur gagal: toast error biasa, onExchangeApplied TIDAK dipanggil, exchange tetap aktif", async () => {
      vi.mocked(useCreateRetur).mockReturnValue(
        vi.fn().mockRejectedValue(new Error("retur gagal")),
      );
      const mockItem = { kode: "D-05", size: "Gamis", harga: 210000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 210000 });
      const onExchangeApplied = vi.fn();
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: buildExchange() as never,
          onExchangeApplied,
        }),
      );
      let res;
      await act(async () => {
        res = await result.current.bayar();
      });
      expect(res).toBeNull();
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Gagal mencatat transaksi"));
      expect(onExchangeApplied).not.toHaveBeenCalled();
      expect(cart.resetCart).not.toHaveBeenCalled();
    });

    it("createRetur sukses tapi createSale gagal: retur TETAP dianggap tersimpan (toast khusus + onExchangeApplied dipanggil)", async () => {
      vi.mocked(useCreateSale).mockReturnValue(
        vi.fn().mockRejectedValue(new Error("jaringan putus")),
      );
      const mockItem = { kode: "D-05", size: "Gamis", harga: 210000, qty: 1 };
      const cart = buildCart({ items: [mockItem as never], total: 210000 });
      const onExchangeApplied = vi.fn();
      const { result } = renderHook(() =>
        useCheckout({
          cart: cart as never,
          location: "gudang",
          buyerName: "",
          buyerHp: "",
          pelangganId: null,
          setPelangganId: vi.fn(),
          exchange: buildExchange() as never,
          onExchangeApplied,
        }),
      );
      let res;
      await act(async () => {
        res = await result.current.bayar();
      });
      expect(res).toBeNull();
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Retur sudah dicatat"));
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Buat transaksi baru"));
      expect(onExchangeApplied).toHaveBeenCalled();
      expect(cart.resetCart).not.toHaveBeenCalled();
    });
  });
});

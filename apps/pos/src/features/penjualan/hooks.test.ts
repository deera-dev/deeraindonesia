import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: {
    from: vi.fn(),
    functions: { invoke: vi.fn().mockResolvedValue({}) },
  },
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(),
  displayName: vi.fn((u) => u?.email ?? "Unknown"),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  getMarketLocation: vi.fn(() => "gudang"),
}));
vi.mock("../../lib/db", () => {
  const storeMock = () => ({
    add: vi.fn().mockResolvedValue(1),
    get: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockResolvedValue(1),
    delete: vi.fn().mockResolvedValue(undefined),
    where: vi.fn().mockReturnThis(),
    equals: vi.fn().mockReturnThis(),
    between: vi.fn().mockReturnThis(),
    reverse: vi.fn().mockReturnThis(),
    sortBy: vi.fn().mockResolvedValue([]),
    filter: vi.fn(() => ({ toArray: async () => [] })),
  });
  return {
    db: {
      sales: storeMock(),
      stok_warna: { get: vi.fn().mockResolvedValue(undefined) },
      transaction: vi.fn((_mode: string, _table: unknown, run: () => unknown) => run()),
    },
  };
});
vi.mock("../../lib/sync", () => ({
  applyStokLocal: vi.fn().mockResolvedValue(undefined),
  applyStokToSupabase: vi.fn(async (a: unknown) => a ?? []),
  deleteSaleFromSupabase: vi.fn().mockResolvedValue(undefined),
  syncSalesForRange: vi.fn().mockResolvedValue(undefined),
  markSaleDeleted: vi.fn(),
  waitForPendingInsert: vi.fn().mockResolvedValue(undefined),
  saveSaleWithStok: vi.fn(),
  updateSaleWithStok: vi.fn().mockResolvedValue(undefined),
}));

import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { supabase } from "@deera/shared/lib/supabase";
import { db } from "../../lib/db";
import {
  applyStokLocal,
  applyStokToSupabase,
  deleteSaleFromSupabase,
  markSaleDeleted,
  saveSaleWithStok,
  syncSalesForRange,
  updateSaleWithStok,
} from "../../lib/sync";
import {
  isSaleSynced,
  splitPendingAdjustments,
  useAdjustStokOnly,
  useCreateRetur,
  useCreateSale,
  useDeleteSale,
  useRecentSales,
  useReverseStokAdjustments,
  useSalesReport,
  useUpdateSale,
} from "./hooks";

const mockUser = { email: "kasir@test.com" };

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, "onLine", { value: true, writable: true, configurable: true });
  vi.mocked(useAuth).mockReturnValue({ user: mockUser as never } as never);
  vi.mocked(displayName).mockReturnValue("kasir@test.com");

  vi.mocked(db.sales.add).mockResolvedValue(1);
  vi.mocked(db.sales.get).mockResolvedValue(undefined);
  vi.mocked(db.sales.update).mockResolvedValue(1);
  vi.mocked(db.sales.delete).mockResolvedValue(undefined);
  (db.sales as any).sortBy.mockResolvedValue([]);

  vi.mocked(saveSaleWithStok).mockResolvedValue({ id: "sup-1", isNew: true });
  vi.mocked(updateSaleWithStok).mockResolvedValue(undefined);
  vi.mocked(applyStokToSupabase).mockImplementation(async (a) => a ?? []);

  vi.mocked(supabase.from).mockReturnValue({
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { id: "sup-1" }, error: null }) as never,
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
  } as never);
});

function localDateStr(d = new Date()) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

describe("useSalesReport", () => {
  it("loads sales and sets loading=false", async () => {
    const { result } = renderHook(() => useSalesReport("today"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.sales).toEqual([]);
  });

  it("resolves date filter: today", async () => {
    const { result } = renderHook(() => useSalesReport("today"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(db.sales.where).toHaveBeenCalledWith("date");
  });

  it("resolves date filter: week (from/to range)", async () => {
    const { result } = renderHook(() => useSalesReport("week"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect((db.sales as any).between).toHaveBeenCalled();
  });

  it("resolves date filter: month", async () => {
    const { result } = renderHook(() => useSalesReport("month"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect((db.sales as any).between).toHaveBeenCalled();
  });

  it("resolves date filter: year", async () => {
    const { result } = renderHook(() => useSalesReport("year"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect((db.sales as any).between).toHaveBeenCalled();
  });

  it("resolves date filter: custom range 2026-07-01:2026-07-04", async () => {
    const { result } = renderHook(() => useSalesReport("2026-07-01:2026-07-04"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect((db.sales as any).between).toHaveBeenCalled();
  });

  it("resolves date filter: specific date string", async () => {
    const { result } = renderHook(() => useSalesReport("2026-07-04"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect((db.sales as any).equals).toHaveBeenCalledWith("2026-07-04");
  });

  it("skips syncSalesForRange when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => useSalesReport("today"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    const { syncSalesForRange } = await import("../../lib/sync");
    expect(syncSalesForRange).not.toHaveBeenCalled();
  });

  it("never shows a slow earlier date over the date now picked", async () => {
    const { syncSalesForRange } = await import("../../lib/sync");
    let finishToday = () => {};
    vi.mocked(syncSalesForRange).mockImplementationOnce(
      () => new Promise<void>((resolve) => (finishToday = resolve)),
    );
    (db.sales as any).sortBy.mockResolvedValue([{ id: 8 }]);
    const { result, rerender } = renderHook(({ day }) => useSalesReport(day), {
      initialProps: { day: "2026-12-28" },
    });
    rerender({ day: "2026-12-08" });
    await waitFor(() => expect(result.current.sales).toEqual([{ id: 8 }]));
    (db.sales as any).sortBy.mockResolvedValue([{ id: 28 }]);
    await act(async () => finishToday());
    expect(result.current.sales).toEqual([{ id: 8 }]);
  });

  it("reload reads from db without syncing", async () => {
    const { result } = renderHook(() => useSalesReport("today"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    const callsBefore = (db.sales as any).sortBy.mock.calls.length;
    await act(async () => {
      await result.current.reload();
    });
    expect((db.sales as any).sortBy.mock.calls.length).toBeGreaterThan(callsBefore);
  });
});

describe("useCreateSale", () => {
  it("adds sale to db and returns localId", async () => {
    const { result } = renderHook(() => useCreateSale());
    const localId = await result.current({
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 2 }], harga: 100000 }],
      total: 200000,
      discount: 0,
      buyerName: "Budi",
      buyerHp: "081",
      pelangganId: null,
      location: "gudang",
    });
    expect(localId).toBe(1);
    expect(db.sales.add).toHaveBeenCalled();
    expect(applyStokLocal).toHaveBeenCalled();
  });

  it("syncs to supabase when online", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [],
      total: 0,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    expect(saveSaleWithStok).toHaveBeenCalled();
  });

  it("does not sync when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [],
      total: 0,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    expect(saveSaleWithStok).not.toHaveBeenCalled();
  });

  it("sertakan client_ref unik di payload sale (idempotency key)", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [],
      total: 0,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(typeof callArgs.client_ref).toBe("string");
    expect(callArgs.client_ref!.length).toBeGreaterThan(0);
    expect(saveSaleWithStok).toHaveBeenCalledWith(
      expect.objectContaining({ client_ref: callArgs.client_ref }),
      { applyStok: true },
    );
  });

  it("isNew=true -> penjualan + potong stok dikirim dalam satu panggilan & notify-sale dikirim", async () => {
    vi.mocked(saveSaleWithStok).mockResolvedValue({ id: "sup-new", isNew: true });
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 1 }], harga: 100000 }],
      total: 100000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    expect(saveSaleWithStok).toHaveBeenCalledTimes(1);
    const [payload, opts] = vi.mocked(saveSaleWithStok).mock.calls[0];
    expect(opts).toEqual({ applyStok: true });
    expect(payload.stok_adjustments).toEqual([
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -1 },
    ]);
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    expect(supabase.functions.invoke).toHaveBeenCalledWith("notify-sale", expect.any(Object));
    expect(db.sales.update).toHaveBeenCalledWith(1, { status: "synced", supabase_id: "sup-new" });
  });

  it("isNew=false (sudah disinkron percobaan lain) -> TIDAK notify lagi, tetap mark synced", async () => {
    vi.mocked(saveSaleWithStok).mockResolvedValue({ id: "sup-existing", isNew: false });
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 1 }], harga: 100000 }],
      total: 100000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
    expect(db.sales.update).toHaveBeenCalledWith(1, {
      status: "synced",
      supabase_id: "sup-existing",
    });
  });

  it("builds stok adjustments from warna items", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "MERAH", qty: 1 }], harga: 100000 }],
      total: 100000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toHaveLength(1);
    expect(callArgs.stok_adjustments![0].delta).toBe(-1);
  });

  it("items with qty=0 are excluded from stok adjustments", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 0 }], harga: 100000 }],
      total: 0,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toHaveLength(0);
  });

  it("continues silently if supabase insert fails", async () => {
    vi.mocked(saveSaleWithStok).mockRejectedValue(new Error("network fail"));
    const { result } = renderHook(() => useCreateSale());
    await expect(
      result.current({
        items: [],
        total: 0,
        discount: 0,
        buyerName: "",
        buyerHp: "",
        pelangganId: null,
        location: "gudang",
      }),
    ).resolves.toBe(1);
  });

  it("simple (colorless) item produces one adjustment with warna '_' (bug fix)", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-02", size: "Midi", qty: 3, warna: null, harga: 90000 }],
      total: 270000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toHaveLength(1);
    expect(callArgs.stok_adjustments![0]).toMatchObject({
      kode: "D-02",
      size: "Midi",
      warna: "_",
      location: "gudang",
      delta: -3,
    });
  });

  it("colored item with multi-location breakdown produces multiple adjustment entries", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [
        {
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          warna: [
            {
              nama: "HITAM",
              qty: 6,
              breakdown: [
                { location: "gudang", qty: 4 },
                { location: "cideng", qty: 2 },
              ],
            },
          ],
        },
      ],
      total: 600000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toHaveLength(2);
    expect(callArgs.stok_adjustments).toEqual(
      expect.arrayContaining([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -4 },
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -2 },
      ]),
    );
    expect(callArgs.location).toBe("gudang");
  });

  it("item without breakdown falls back to single fallbackLocation (regression, gabungan off)", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-01", size: "Midi", harga: 100000, warna: [{ nama: "MERAH", qty: 2 }] }],
      total: 200000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "cideng",
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toEqual([
      { kode: "D-01", size: "Midi", warna: "MERAH", location: "cideng", delta: -2 },
    ]);
  });

  // Dipakai utk keep "terkirim": stok sudah dikurangi lebih dulu via
  // useAdjustStokOnly, jadi createSale tidak boleh mengurangi lagi —
  // cuma menyalin stok_adjustments yang sudah diterapkan ke baris sales.
  it("skipStockAdjustment: TIDAK memanggil applyStokLocal/applyStokToSupabase, stok_adjustments dari parameter", async () => {
    const given = [{ kode: "D-09", size: "Midi", warna: "_", location: "gudang", delta: -2 }];
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [{ kode: "D-09", size: "Midi", qty: 2, harga: 50000 }],
      total: 100000,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
      skipStockAdjustment: true,
      stokAdjustments: given,
    });
    expect(applyStokLocal).not.toHaveBeenCalled();
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    expect(vi.mocked(saveSaleWithStok).mock.calls[0][1]).toEqual({ applyStok: false });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toEqual(given);
    expect(callArgs.skip_stok_remote).toBe(true);
  });

  it("transaksi biasa tidak ditandai skip_stok_remote", async () => {
    const { result } = renderHook(() => useCreateSale());
    await result.current({
      items: [],
      total: 0,
      discount: 0,
      buyerName: "",
      buyerHp: "",
      pelangganId: null,
      location: "gudang",
    });
    expect(vi.mocked(db.sales.add).mock.calls[0][0]).not.toHaveProperty("skip_stok_remote");
  });
});

describe("useAdjustStokOnly", () => {
  it("mengurangi stok (sign -1) tanpa membuat baris sales, mengembalikan adjustment yg diterapkan", async () => {
    const { result } = renderHook(() => useAdjustStokOnly());
    const adjs = await result.current({
      items: [{ kode: "D-05", size: "Midi", qty: 2, harga: 50000 }],
      location: "cideng",
      sign: -1,
    });
    expect(db.sales.add).not.toHaveBeenCalled();
    expect(applyStokLocal).toHaveBeenCalledWith(adjs);
    expect(applyStokToSupabase).toHaveBeenCalledWith(adjs);
    expect(adjs).toEqual([
      { kode: "D-05", size: "Midi", warna: "_", location: "cideng", delta: -2 },
    ]);
  });

  it("stok server kurang: memakai jumlah yang benar-benar dipotong server", async () => {
    vi.mocked(applyStokToSupabase).mockImplementationOnce(async (a) =>
      (a ?? []).map((x) => ({ ...x, delta: -1, delta_diminta: x.delta })),
    );
    const { result } = renderHook(() => useAdjustStokOnly());
    const adjs = await result.current({
      items: [{ kode: "D-05", size: "Midi", qty: 2, harga: 50000 }],
      location: "cideng",
      sign: -1,
    });
    expect(adjs).toEqual([
      { kode: "D-05", size: "Midi", warna: "_", location: "cideng", delta: -1, delta_diminta: -2 },
    ]);
    expect(applyStokLocal).toHaveBeenCalledWith(adjs);
  });

  it("offline -> menolak (stok server harus ikut berkurang), stok lokal tidak diubah", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => useAdjustStokOnly());
    await expect(
      result.current({
        items: [{ kode: "D-05", size: "Midi", qty: 1, harga: 50000 }],
        location: "gudang",
      }),
    ).rejects.toThrow("koneksi");
    expect(applyStokLocal).not.toHaveBeenCalled();
    expect(applyStokToSupabase).not.toHaveBeenCalled();
  });

  it("server gagal -> error diteruskan, stok lokal tidak diubah", async () => {
    vi.mocked(applyStokToSupabase).mockRejectedValueOnce(new Error("net fail"));
    const { result } = renderHook(() => useAdjustStokOnly());
    await expect(
      result.current({
        items: [{ kode: "D-05", size: "Midi", qty: 1, harga: 50000 }],
        location: "gudang",
      }),
    ).rejects.toThrow("net fail");
    expect(applyStokLocal).not.toHaveBeenCalled();
  });

  it("tidak ada item valid -> tidak memanggil applyStokLocal sama sekali", async () => {
    const { result } = renderHook(() => useAdjustStokOnly());
    const adjs = await result.current({
      items: [{ kode: "D-05", size: "Midi", qty: 0 }],
      location: "gudang",
    });
    expect(adjs).toEqual([]);
    expect(applyStokLocal).not.toHaveBeenCalled();
  });
});

describe("useReverseStokAdjustments", () => {
  it("membalik tanda delta lalu menerapkannya (lokal + supabase)", async () => {
    const { result } = renderHook(() => useReverseStokAdjustments());
    const given = [{ kode: "D-09", size: "Midi", warna: "_", location: "gudang", delta: -2 }];
    const reversed = await result.current(given);
    expect(reversed).toEqual([
      { kode: "D-09", size: "Midi", warna: "_", location: "gudang", delta: 2 },
    ]);
    expect(applyStokLocal).toHaveBeenCalledWith(reversed);
    expect(applyStokToSupabase).toHaveBeenCalledWith(reversed);
  });

  it("offline -> menolak", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => useReverseStokAdjustments());
    await expect(
      result.current([{ kode: "D-09", size: "Midi", warna: "_", location: "gudang", delta: -2 }]),
    ).rejects.toThrow("koneksi");
    expect(applyStokLocal).not.toHaveBeenCalled();
  });

  it("array kosong -> tidak memanggil apa-apa", async () => {
    const { result } = renderHook(() => useReverseStokAdjustments());
    const reversed = await result.current([]);
    expect(reversed).toEqual([]);
    expect(applyStokLocal).not.toHaveBeenCalled();
  });
});

describe("useCreateRetur", () => {
  beforeEach(() => {
    vi.mocked(db.sales.add).mockImplementation((async (row: object) => {
      vi.mocked(db.sales.get).mockResolvedValue({ ...row, id: 1 } as never);
      return 1;
    }) as never);
  });

  it("keeps the pelanggan and marks each item with the original sale reference", async () => {
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: {
        location: "gudang",
        buyer_name: "Budi",
        pelanggan_id: "p1",
        client_ref: "ref-9",
      } as never,
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 1 }], harga: 100000 }],
      total: 100000,
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.pelanggan_id).toBe("p1");
    expect(callArgs.items![0].retur_dari).toBe("ref-9");
  });

  it("leaves items without a reference when the original sale has none", async () => {
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: { id: 7, location: "gudang" } as never,
      items: [{ kode: "D-01", size: "Midi", qty: 1, harga: 100000 }],
      total: 100000,
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.pelanggan_id).toBeNull();
    expect(callArgs.items![0].retur_dari).toBeUndefined();
  });

  it("adds retur to db with positive delta", async () => {
    const { result } = renderHook(() => useCreateRetur());
    const originalSale = { location: "gudang", buyer_name: "Budi", buyer_hp: "081" };
    const localId = await result.current({
      originalSale: originalSale as never,
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 1 }], harga: 100000 }],
      total: 100000,
    });
    expect(localId).toBe(1);
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.type).toBe("retur");
    expect(callArgs.stok_adjustments![0].delta).toBe(1);
  });

  it("syncs to supabase when online", async () => {
    const { result } = renderHook(() => useCreateRetur());
    await result.current({ originalSale: { location: "gudang" } as never, items: [], total: 0 });
    expect(saveSaleWithStok).toHaveBeenCalled();
  });

  it("does not sync when offline", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    const { result } = renderHook(() => useCreateRetur());
    await result.current({ originalSale: { location: "gudang" } as never, items: [], total: 0 });
    expect(saveSaleWithStok).not.toHaveBeenCalled();
  });

  it("sertakan client_ref unik di payload retur (idempotency key)", async () => {
    const { result } = renderHook(() => useCreateRetur());
    await result.current({ originalSale: { location: "gudang" } as never, items: [], total: 0 });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(typeof callArgs.client_ref).toBe("string");
    expect(callArgs.client_ref!.length).toBeGreaterThan(0);
  });

  it("isNew=false (race dgn flush) -> tetap mark synced, tanpa potong stok terpisah", async () => {
    vi.mocked(saveSaleWithStok).mockResolvedValue({ id: "sup-existing-retur", isNew: false });
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: { location: "gudang" } as never,
      items: [{ kode: "D-01", size: "Midi", warna: [{ nama: "HITAM", qty: 1 }], harga: 100000 }],
      total: 100000,
    });
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    expect(db.sales.update).toHaveBeenCalledWith(1, {
      status: "synced",
      supabase_id: "sup-existing-retur",
    });
  });

  it("full retur of a multi-location sale exactly reverses original adjustments", async () => {
    const originalSale = {
      location: "gudang",
      stok_adjustments: [
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -4 },
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -2 },
      ],
    };
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: originalSale as never,
      items: [{ kode: "D-01", size: "Midi", harga: 100000, warna: [{ nama: "HITAM", qty: 6 }] }],
      total: 600000,
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toEqual(
      expect.arrayContaining([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 4 },
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: 2 },
      ]),
    );
    expect(callArgs.stok_adjustments).toHaveLength(2);
  });

  it("partial retur distributes proportionally with largest-remainder rounding (4 gudang + 2 cideng sold, retur 3 -> 2 gudang + 1 cideng)", async () => {
    const originalSale = {
      location: "gudang",
      stok_adjustments: [
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -4 },
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: -2 },
      ],
    };
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: originalSale as never,
      items: [{ kode: "D-01", size: "Midi", harga: 100000, warna: [{ nama: "HITAM", qty: 3 }] }],
      total: 300000,
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toEqual(
      expect.arrayContaining([
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 2 },
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "cideng", delta: 1 },
      ]),
    );
    expect(callArgs.stok_adjustments).toHaveLength(2);
  });

  it("retur with no matching original adjustments falls back fully to fallbackLocation (legacy sale, regression)", async () => {
    const originalSale = { location: "gudang", stok_adjustments: [] };
    const { result } = renderHook(() => useCreateRetur());
    await result.current({
      originalSale: originalSale as never,
      items: [{ kode: "D-01", size: "Midi", harga: 100000, warna: [{ nama: "HITAM", qty: 3 }] }],
      total: 300000,
    });
    const callArgs = vi.mocked(db.sales.add).mock.calls[0][0];
    expect(callArgs.stok_adjustments).toEqual([
      { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: 3 },
    ]);
  });
});

describe("useUpdateSale", () => {
  it("updates local db for pending sale (no supabase_id)", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      items: [],
      discount: 0,
      edit_history: [],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      items: [],
      discount: 0,
      buyer_name: "A",
      buyer_hp: "081",
    } as never);
    expect(db.sales.update).toHaveBeenCalled();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("throws when offline with supabase_id", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      items: [],
      discount: 0,
      edit_history: [],
    });
    const { result } = renderHook(() => useUpdateSale());
    await expect(
      result.current({ id: 1, supabase_id: "sup-1", items: [], discount: 0 } as never),
    ).rejects.toThrow("koneksi");
  });

  it("updates supabase first when online with supabase_id", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      items: [],
      discount: 0,
      edit_history: [],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      supabase_id: "sup-1",
      items: [],
      discount: 0,
      buyer_name: "A",
      buyer_hp: "",
    } as never);
    expect(updateSaleWithStok).toHaveBeenCalledWith(
      "sup-1",
      expect.objectContaining({ buyer_name: "A" }),
      expect.any(Array),
    );
    expect(vi.mocked(updateSaleWithStok).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(db.sales.update).mock.invocationCallOrder[0],
    );
  });

  it("server gagal -> error diteruskan, data lokal tidak diubah", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      items: [],
      discount: 0,
      edit_history: [],
    });
    vi.mocked(updateSaleWithStok).mockRejectedValueOnce(
      new Error("Transaksi tidak ditemukan di server"),
    );
    const { result } = renderHook(() => useUpdateSale());
    await expect(
      result.current({ id: 1, supabase_id: "sup-1", items: [], discount: 0 } as never),
    ).rejects.toThrow("tidak ditemukan");
    expect(db.sales.update).not.toHaveBeenCalled();
    expect(applyStokLocal).not.toHaveBeenCalled();
  });

  it("recomputes stok_adjustments and includes them in the local patch", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      location: "gudang",
      discount: 0,
      items: [{ kode: "D-01", size: "Midi", qty: 3, harga: 100000 }],
    } as never);
    const patch = vi.mocked(db.sales.update).mock.calls[0][1];
    expect((patch as any).stok_adjustments).toEqual([
      { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -3 },
    ]);
  });

  it("applies reverse-old + apply-new stock diff locally for a pending sale", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      location: "gudang",
      discount: 0,
      items: [{ kode: "D-01", size: "Midi", qty: 3, harga: 100000 }],
    } as never);
    expect(applyStokLocal).toHaveBeenCalled();
    const diff = vi.mocked(applyStokLocal).mock.calls[0][0];
    expect(diff).toEqual(
      expect.arrayContaining([
        { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: 2 },
        { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -3 },
      ]),
    );
  });

  it("produces a net-zero stock diff (reverse + new cancel out) when items are unchanged", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      location: "gudang",
      discount: 0,
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
    } as never);
    const diff = vi.mocked(applyStokLocal).mock.calls[0][0];
    const net = diff
      .filter((a) => a.kode === "D-01" && a.location === "gudang")
      .reduce((s, a) => s + a.delta, 0);
    expect(net).toBe(0);
  });

  it("sends the new stok_adjustments + stock diff to the server in one call when supabase_id exists", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      supabase_id: "sup-1",
      location: "gudang",
      discount: 0,
      items: [{ kode: "D-01", size: "Midi", qty: 3, harga: 100000 }],
    } as never);
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    const [id, supabasePayload, stockDiff] = vi.mocked(updateSaleWithStok).mock.calls[0];
    expect(id).toBe("sup-1");
    expect(supabasePayload.stok_adjustments).toEqual([
      { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -3 },
    ]);
    expect(stockDiff).toEqual(
      expect.arrayContaining([
        { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: 2 },
        { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -3 },
      ]),
    );
  });

  it("does not touch the server for a pending sale (no supabase_id)", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      location: "gudang",
      discount: 0,
      items: [{ kode: "D-01", size: "Midi", qty: 3, harga: 100000 }],
    } as never);
    expect(applyStokToSupabase).not.toHaveBeenCalled();
    expect(updateSaleWithStok).not.toHaveBeenCalled();
  });

  it("computes stock adjustments for a newly-added warna item during an edit session", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      location: "gudang",
      discount: 0,
      edit_history: [],
      items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 100000 }],
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -2 }],
    });
    const { result } = renderHook(() => useUpdateSale());
    await result.current({
      id: 1,
      location: "gudang",
      discount: 0,
      items: [
        { kode: "D-01", size: "Midi", qty: 2, harga: 100000 },
        { kode: "D-04", size: "Gamis", harga: 100000, warna: [{ nama: "HITAM", qty: 1 }] },
      ],
    } as never);
    const diff = vi.mocked(applyStokLocal).mock.calls[0][0];
    expect(diff).toEqual(
      expect.arrayContaining([
        { kode: "D-04", size: "Gamis", warna: "HITAM", location: "gudang", delta: -1 },
      ]),
    );
  });
});

describe("useDeleteSale", () => {
  it("deletes pending sale from db only (no supabase_id)", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({ id: 1, supabase_id: null, stok_adjustments: [] });
    const { result } = renderHook(() => useDeleteSale());
    await result.current({ id: 1 } as never);
    expect(db.sales.delete).toHaveBeenCalledWith(1);
    expect(deleteSaleFromSupabase).not.toHaveBeenCalled();
  });

  it("deletes from supabase first when supabase_id present", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      stok_adjustments: [],
    });
    const { result } = renderHook(() => useDeleteSale());
    await result.current({ id: 1 } as never);
    expect(deleteSaleFromSupabase).toHaveBeenCalled();
    expect(db.sales.delete).toHaveBeenCalledWith(1);
  });

  it("throws when offline and supabase_id present", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-1",
      stok_adjustments: [],
    });
    const { result } = renderHook(() => useDeleteSale());
    await expect(result.current({ id: 1 } as never)).rejects.toThrow("koneksi");
    expect(db.sales.delete).not.toHaveBeenCalled();
  });

  it("reverses stok locally after delete", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: null,
      stok_adjustments: [
        { kode: "D-01", size: "Midi", warna: "HITAM", location: "gudang", delta: -2 },
      ],
    });
    const { result } = renderHook(() => useDeleteSale());
    await result.current({ id: 1 } as never);
    expect(applyStokLocal).toHaveBeenCalled();
    const callArgs = vi.mocked(applyStokLocal).mock.calls[0][0];
    expect(callArgs[0].delta).toBe(2);
  });

  it("marks supabase_id as deleted", async () => {
    vi.mocked(db.sales.get).mockResolvedValue({
      id: 1,
      supabase_id: "sup-del",
      stok_adjustments: [],
    });
    const { result } = renderHook(() => useDeleteSale());
    await result.current({ id: 1 } as never);
    expect(markSaleDeleted).toHaveBeenCalledWith("sup-del");
  });

  it("falls back to passed sale if db.get returns undefined", async () => {
    vi.mocked(db.sales.get).mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeleteSale());
    await result.current({ id: 99, supabase_id: null, stok_adjustments: [] } as never);
    expect(db.sales.delete).toHaveBeenCalledWith(99);
  });
});

describe("splitPendingAdjustments (sisa 'belum masukin warna')", () => {
  function stokRows(map) {
    vi.mocked(db.stok_warna.get as any).mockImplementation(
      async ([kode, size, warna]: any) => (map as any)[`${kode}|${size}|${warna}`],
    );
  }
  const adj = (warna, qty) => ({
    kode: "D-1",
    size: "Midi",
    warna,
    location: "gudang",
    delta: -qty,
  });

  it("warna stok 0 → seluruhnya diambil dari sisa _", async () => {
    stokRows({ "D-1|Midi|_": { gudang: 20 } });
    const out = await splitPendingAdjustments([adj("MERAH", 2), adj("HIJAU", 2)]);
    expect(out).toEqual([
      { ...adj("_", 2), delta: -2 },
      { ...adj("_", 2), delta: -2 },
    ]);
  });

  it("stok warna dipakai dulu, kekurangan dari sisa _", async () => {
    stokRows({ "D-1|Midi|MERAH": { gudang: 1 }, "D-1|Midi|_": { gudang: 5 } });
    const out = await splitPendingAdjustments([adj("MERAH", 3)]);
    expect(out).toEqual([adj("MERAH", 1), adj("_", 2)]);
  });

  it("sisa dibagi antar warna dalam satu transaksi & tidak minus", async () => {
    stokRows({ "D-1|Midi|_": { gudang: 3 } });
    const out = await splitPendingAdjustments([adj("A", 2), adj("B", 2)]);
    expect(out).toEqual([adj("_", 2), adj("B", 1), adj("_", 1)]);
  });

  it("tanpa baris _ → tidak berubah", async () => {
    stokRows({ "D-1|Midi|MERAH": { gudang: 1 } });
    const input = [adj("MERAH", 3)];
    expect(await splitPendingAdjustments(input)).toEqual(input);
  });

  it("produk tanpa warna (warna _) & delta positif dilewati apa adanya", async () => {
    const input = [adj("_", 2), { ...adj("MERAH", 1), delta: 1 }];
    expect(await splitPendingAdjustments(input)).toEqual(input);
  });

  it("edit: reversed dianggap sudah diterapkan lebih dulu", async () => {
    stokRows({ "D-1|Midi|_": { gudang: 0 } });
    const reversed = [{ ...adj("_", 2), delta: 2 }];
    const out = await splitPendingAdjustments([adj("MERAH", 2)], reversed);
    expect(out).toEqual([adj("_", 2)]);
  });
});

describe("isSaleSynced", () => {
  it("true hanya kalau transaksi lokal sudah terkirim ke server", async () => {
    vi.mocked(db.sales.get).mockResolvedValueOnce({ status: "synced" } as never);
    expect(await isSaleSynced(1)).toBe(true);
    vi.mocked(db.sales.get).mockResolvedValueOnce({ status: "pending" } as never);
    expect(await isSaleSynced(2)).toBe(false);
    vi.mocked(db.sales.get).mockResolvedValueOnce(undefined);
    expect(await isSaleSynced(3)).toBe(false);
  });
});

describe("useRecentSales", () => {
  it("reads the sales on this phone without returns, and stays empty when that fails", async () => {
    const rows = [{ id: 1, type: "sale" }];
    let keeps: ((s: { type: string }) => boolean) | undefined;
    const query = {
      aboveOrEqual: vi.fn().mockReturnThis(),
      filter: vi.fn((f) => {
        keeps = f;
        return query;
      }),
      reverse: vi.fn().mockReturnThis(),
      sortBy: vi.fn().mockResolvedValueOnce(rows).mockRejectedValueOnce(new Error("rusak")),
    };
    vi.mocked(db.sales.where).mockReturnValue(query as never);
    const { result } = renderHook(() => useRecentSales());
    await waitFor(() => expect(result.current.recentSales).toEqual(rows));
    expect(keeps?.({ type: "retur" })).toBe(false);
    expect(syncSalesForRange).not.toHaveBeenCalled();
    await act(() => result.current.reloadRecent());
    expect(result.current.recentSales).toEqual([]);
  });
});

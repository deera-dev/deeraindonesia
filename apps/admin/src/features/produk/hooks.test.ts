import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useStokMapQuery = vi.fn();
const useKodeBelumKePasarQuery = vi.fn();
const useStokWarnaByKodeQuery = vi.fn();
const useStokWarnaRowsQuery = vi.fn();
const useApplyKoreksiStokMutation = vi.fn();
const useProducedByKodeQuery = vi.fn();
const useDikirimByKodeQuery = vi.fn();
const useSalesByKodeQuery = vi.fn();
const useReturByKodeQuery = vi.fn();
const useRejectsQuery = vi.fn();
const useSalesDetailByKodeQuery = vi.fn();
const useSaveProductMutation = vi.fn();
const useDeleteProductCascadeMutation = vi.fn();
const useToggleProductDiscontinuedMutation = vi.fn();
const useKolaseByKodeQuery = vi.fn();
vi.mock("./queries", () => ({
  useStokMapQuery: (...args) => useStokMapQuery(...args),
  useKodeBelumKePasarQuery: (...args) => useKodeBelumKePasarQuery(...args),
  useStokWarnaByKodeQuery: (...args) => useStokWarnaByKodeQuery(...args),
  useStokWarnaRowsQuery: (...args) => useStokWarnaRowsQuery(...args),
  useApplyKoreksiStokMutation: (...args) => useApplyKoreksiStokMutation(...args),
  useProducedByKodeQuery: (...args) => useProducedByKodeQuery(...args),
  useDikirimByKodeQuery: (...args) => useDikirimByKodeQuery(...args),
  useSalesByKodeQuery: (...args) => useSalesByKodeQuery(...args),
  useReturByKodeQuery: (...args) => useReturByKodeQuery(...args),
  useRejectsQuery: (...args) => useRejectsQuery(...args),
  useSalesDetailByKodeQuery: (...args) => useSalesDetailByKodeQuery(...args),
  useSaveProductMutation: (...args) => useSaveProductMutation(...args),
  useDeleteProductCascadeMutation: (...args) => useDeleteProductCascadeMutation(...args),
  useToggleProductDiscontinuedMutation: (...args) => useToggleProductDiscontinuedMutation(...args),
  useKolaseByKodeQuery: (...args) => useKolaseByKodeQuery(...args),
}));

const {
  useStokMap,
  useKodeBelumKePasar,
  useStokWarnaByKode,
  useStokWarnaRows,
  useApplyKoreksiStok,
  useProducedByKode,
  useDikirimByKode,
  useSalesByKode,
  useReturBySize,
  useRejectBySize,
  useSalesDetailByKode,
  useSaveProduct,
  useDeleteProductCascade,
  useToggleProductDiscontinued,
  usePushNotification,
  useKolaseByKode,
} = await import("./hooks");

beforeEach(() => {
  useStokMapQuery.mockReset();
  useKodeBelumKePasarQuery.mockReset();
  useStokWarnaByKodeQuery.mockReset();
  useStokWarnaRowsQuery.mockReset();
  useApplyKoreksiStokMutation.mockReset();
  useProducedByKodeQuery.mockReset();
  useDikirimByKodeQuery.mockReset();
  useSalesDetailByKodeQuery.mockReset();
  useSaveProductMutation.mockReset();
  useDeleteProductCascadeMutation.mockReset();
  useToggleProductDiscontinuedMutation.mockReset();
});

describe("useStokMap", () => {
  it("mengembalikan stokMap dari data & reload dari refetch", () => {
    const refetch = vi.fn();
    const data = { A: { gudang: 1 } };
    useStokMapQuery.mockReturnValue({ data, refetch });

    const { result } = renderHook(() => useStokMap());

    expect(result.current.stokMap).toBe(data);
    expect(result.current.reload).toBe(refetch);
  });

  it("fallback stokMap ke {} saat data undefined", () => {
    useStokMapQuery.mockReturnValue({ data: undefined, refetch: vi.fn() });

    const { result } = renderHook(() => useStokMap());

    expect(result.current.stokMap).toEqual({});
  });
});

describe("useKodeBelumKePasar", () => {
  it("mengembalikan data dari query", () => {
    const data = { "D-108-QUE": ["cideng", "tegalgubug"] };
    useKodeBelumKePasarQuery.mockReturnValue({ data });

    const { result } = renderHook(() => useKodeBelumKePasar());

    expect(result.current).toBe(data);
  });

  it("fallback ke {} saat data undefined", () => {
    useKodeBelumKePasarQuery.mockReturnValue({ data: undefined });

    const { result } = renderHook(() => useKodeBelumKePasar());

    expect(result.current).toEqual({});
  });
});

describe("useStokWarnaByKode", () => {
  it("meneruskan kode & options ke query, mengembalikan stokWarnaMap & loading", () => {
    const data = { Midi: { HITAM: {} } };
    useStokWarnaByKodeQuery.mockReturnValue({ data, isLoading: false });

    const { result } = renderHook(() => useStokWarnaByKode("D-01-OSK", { enabled: true }));

    expect(useStokWarnaByKodeQuery).toHaveBeenCalledWith("D-01-OSK", { enabled: true });
    expect(result.current.stokWarnaMap).toBe(data);
    expect(result.current.loading).toBe(false);
  });

  it("fallback stokWarnaMap ke {} saat data undefined", () => {
    useStokWarnaByKodeQuery.mockReturnValue({ data: undefined, isLoading: true });

    const { result } = renderHook(() => useStokWarnaByKode(undefined as never));

    expect(result.current.stokWarnaMap).toEqual({});
    expect(result.current.loading).toBe(true);
  });
});

describe("useProducedByKode", () => {
  it("meneruskan kode ke query, mengembalikan producedBySize & isLoading", () => {
    const data = { Midi: 14, "Gamis Jumbo": 7 };
    useProducedByKodeQuery.mockReturnValue({ data, isLoading: false });

    const { result } = renderHook(() => useProducedByKode("D-01-OSK"));

    expect(useProducedByKodeQuery).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.producedBySize).toBe(data);
    expect(result.current.isLoading).toBe(false);
  });

  it("fallback producedBySize ke {} saat data undefined", () => {
    useProducedByKodeQuery.mockReturnValue({ data: undefined, isLoading: true });

    const { result } = renderHook(() => useProducedByKode(undefined as never));

    expect(result.current.producedBySize).toEqual({});
    expect(result.current.isLoading).toBe(true);
  });
});

describe("useDikirimByKode", () => {
  it("meneruskan kode ke query, mengembalikan data (per ukuran) & isLoading", () => {
    const data = { Midi: { gudang: 4, cideng: 2, tegalgubug: 0, total: 6 } };
    useDikirimByKodeQuery.mockReturnValue({ data, isLoading: false });

    const { result } = renderHook(() => useDikirimByKode("D-01-OSK"));

    expect(useDikirimByKodeQuery).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
    expect(result.current.isLoading).toBe(false);
  });

  it("fallback data ke {} saat data undefined", () => {
    useDikirimByKodeQuery.mockReturnValue({ data: undefined, isLoading: true });

    const { result } = renderHook(() => useDikirimByKode(undefined as never));

    expect(result.current.data).toEqual({});
    expect(result.current.isLoading).toBe(true);
  });
});

describe("useSalesDetailByKode", () => {
  it("meneruskan kode ke query, mengembalikan data & isLoading", () => {
    const data = [
      {
        id: "s1",
        created_at: "2026-08-20T10:00:00Z",
        buyer_name: "Alex",
        buyer_hp: "0812",
        location: "gudang",
        qty: 2,
      },
    ];
    useSalesDetailByKodeQuery.mockReturnValue({ data, isLoading: false });

    const { result } = renderHook(() => useSalesDetailByKode("D-01-OSK"));

    expect(useSalesDetailByKodeQuery).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
    expect(result.current.isLoading).toBe(false);
  });

  it("fallback data ke [] saat data undefined", () => {
    useSalesDetailByKodeQuery.mockReturnValue({ data: undefined, isLoading: true });

    const { result } = renderHook(() => useSalesDetailByKode(undefined as never));

    expect(result.current.data).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });
});

describe("useSaveProduct", () => {
  it("mengembalikan fungsi yang memanggil mutateAsync dengan payload", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({ kode: "D-01-OSK" });
    useSaveProductMutation.mockReturnValue({ mutateAsync });

    const { result } = renderHook(() => useSaveProduct());
    const payload = { isEdit: false };
    await result.current(payload as never);

    expect(mutateAsync).toHaveBeenCalledWith(payload);
  });
});

describe("useDeleteProductCascade", () => {
  it("mengembalikan fungsi yang memanggil mutateAsync dengan kode", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    useDeleteProductCascadeMutation.mockReturnValue({ mutateAsync });

    const { result } = renderHook(() => useDeleteProductCascade());
    await result.current("D-99-OSK");

    expect(mutateAsync).toHaveBeenCalledWith("D-99-OSK");
  });
});

describe("useToggleProductDiscontinued", () => {
  it("mengembalikan fungsi yang memanggil mutateAsync dengan kode dan discontinued", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    useToggleProductDiscontinuedMutation.mockReturnValue({ mutateAsync });

    const { result } = renderHook(() => useToggleProductDiscontinued());
    await result.current("D-99-OSK", true);

    expect(mutateAsync).toHaveBeenCalledWith({
      kode: "D-99-OSK",
      discontinued: true,
    });
  });
});

describe("useStokWarnaRows", () => {
  it("meneruskan kode & size ke query, mengembalikan rows & loading", () => {
    const data = [{ warna: "HITAM", gudang: 5, updated_at: "2026-11-01" }];
    useStokWarnaRowsQuery.mockReturnValue({ data, isLoading: false });

    const { result } = renderHook(() => useStokWarnaRows("D-01-OSK", "Midi"));

    expect(useStokWarnaRowsQuery).toHaveBeenCalledWith("D-01-OSK", "Midi");
    expect(result.current.rows).toBe(data);
    expect(result.current.loading).toBe(false);
  });

  it("fallback rows ke [] saat data undefined", () => {
    useStokWarnaRowsQuery.mockReturnValue({ data: undefined, isLoading: true });

    const { result } = renderHook(() => useStokWarnaRows("D-01-OSK", undefined as never));

    expect(result.current.rows).toEqual([]);
    expect(result.current.loading).toBe(true);
  });
});

describe("useApplyKoreksiStok", () => {
  it("mengembalikan apply yang memanggil mutateAsync dengan payload, & applying dari isPending", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    useApplyKoreksiStokMutation.mockReturnValue({ mutateAsync, isPending: true });

    const { result } = renderHook(() => useApplyKoreksiStok());
    const payload = { kode: "D-01-OSK", size: "Midi", rows: [], changes: [] };
    await result.current.apply(payload);

    expect(mutateAsync).toHaveBeenCalledWith(payload);
    expect(result.current.applying).toBe(true);
  });
});

describe("re-export usePushNotification", () => {
  it("mengekspor usePushNotification", () => {
    expect(typeof usePushNotification).toBe("function");
  });
});

describe("useKolaseByKode", () => {
  it("mengembalikan kolaseByKode dari data, {} saat belum ada", () => {
    useKolaseByKodeQuery.mockReturnValueOnce({ data: undefined, isLoading: true });
    const { result, rerender } = renderHook(() => useKolaseByKode());
    expect(result.current).toEqual({ kolaseByKode: {}, loading: true });

    useKolaseByKodeQuery.mockReturnValueOnce({
      data: { "D-01": { image: "a.png", thumb: "a.jpg" } },
      isLoading: false,
    });
    rerender();
    expect(result.current.kolaseByKode).toEqual({ "D-01": { image: "a.png", thumb: "a.jpg" } });
    expect(useKolaseByKodeQuery).toHaveBeenLastCalledWith(true);
  });
});

describe("data untuk stok seharusnya: gagal dimuat tidak sama dengan 0", () => {
  it.each([
    ["useSalesByKode", useSalesByKode, useSalesByKodeQuery],
    ["useDikirimByKode", useDikirimByKode, useDikirimByKodeQuery],
    ["useReturBySize", useReturBySize, useReturByKodeQuery],
    ["useRejectBySize", useRejectBySize, useRejectsQuery],
    ["useProducedByKode", useProducedByKode, useProducedByKodeQuery],
  ] as const)("%s meneruskan isError", (_, hook, query) => {
    query.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    const { result } = renderHook(() => hook("D-01-OSK"));
    expect(result.current.isError).toBe(true);
  });

  it("adds the rejects of all colors up per size", () => {
    useRejectsQuery.mockReturnValue({
      data: { "D-01-OSK": { Midi: { A: 2, B: 1 }, Gamis: { A: 4 } } },
      isLoading: false,
    });
    const { result } = renderHook(() => useRejectBySize("D-01-OSK"));
    expect(result.current.rejectBySize).toEqual({ Midi: 3, Gamis: 4 });
  });
});

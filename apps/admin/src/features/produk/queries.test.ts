import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestQueryClient } from "../../../../../test/helpers/queryClient";
import { createQueryWrapper } from "../../../../../test/helpers/renderWithProviders";

const fetchStokMap = vi.fn();
const fetchKodeBelumKePasar = vi.fn();
const fetchStokWarnaByKode = vi.fn();
const fetchStokWarnaRows = vi.fn();
const applyKoreksiStok = vi.fn();
const fetchProducedByKode = vi.fn();
const fetchDikirimByKode = vi.fn();
const fetchSalesDetailByKode = vi.fn();
const saveProduct = vi.fn();
const deleteProductCascade = vi.fn();
const toggleProductDiscontinued = vi.fn();
const fetchProductBadges = vi.fn();
vi.mock("./api", () => ({
  fetchStokMap: (...args) => fetchStokMap(...args),
  fetchKodeBelumKePasar: (...args) => fetchKodeBelumKePasar(...args),
  fetchStokWarnaByKode: (...args) => fetchStokWarnaByKode(...args),
  fetchStokWarnaRows: (...args) => fetchStokWarnaRows(...args),
  applyKoreksiStok: (...args) => applyKoreksiStok(...args),
  fetchProducedByKode: (...args) => fetchProducedByKode(...args),
  fetchDikirimByKode: (...args) => fetchDikirimByKode(...args),
  fetchSalesDetailByKode: (...args) => fetchSalesDetailByKode(...args),
  saveProduct: (...args) => saveProduct(...args),
  deleteProductCascade: (...args) => deleteProductCascade(...args),
  toggleProductDiscontinued: (...args) => toggleProductDiscontinued(...args),
  fetchProductBadges: (...args) => fetchProductBadges(...args),
}));

const invalidateProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => invalidateProductsMock,
}));

const {
  useProductBadgesQuery,
  produkKeys,
  useStokMapQuery,
  useKodeBelumKePasarQuery,
  useStokWarnaByKodeQuery,
  useStokWarnaRowsQuery,
  useProducedByKodeQuery,
  useDikirimByKodeQuery,
  useSalesDetailByKodeQuery,
  useSaveProductMutation,
  useDeleteProductCascadeMutation,
  useToggleProductDiscontinuedMutation,
  useApplyKoreksiStokMutation,
} = await import("./queries");

beforeEach(() => {
  fetchStokMap.mockReset();
  fetchKodeBelumKePasar.mockReset();
  fetchStokWarnaByKode.mockReset();
  fetchStokWarnaRows.mockReset();
  applyKoreksiStok.mockReset();
  fetchProducedByKode.mockReset();
  fetchDikirimByKode.mockReset();
  fetchSalesDetailByKode.mockReset();
  saveProduct.mockReset();
  deleteProductCascade.mockReset();
  toggleProductDiscontinued.mockReset();
  invalidateProductsMock.mockReset();
});

describe("useStokMapQuery", () => {
  it("memanggil fetchStokMap dan mengembalikan data", async () => {
    const data = { "D-01-OSK": { gudang: 1 } };
    fetchStokMap.mockResolvedValue(data);

    const { result } = renderHook(() => useStokMapQuery(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(data);
    expect(fetchStokMap).toHaveBeenCalled();
  });
});

describe("useKodeBelumKePasarQuery", () => {
  it("memanggil fetchKodeBelumKePasar dan mengembalikan data", async () => {
    const data = { "D-108-QUE": ["cideng", "tegalgubug"] };
    fetchKodeBelumKePasar.mockResolvedValue(data);

    const { result } = renderHook(() => useKodeBelumKePasarQuery(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(data);
    expect(fetchKodeBelumKePasar).toHaveBeenCalled();
  });
});

describe("useStokWarnaByKodeQuery", () => {
  it("memanggil fetchStokWarnaByKode dengan kode saat enabled & kode tersedia", async () => {
    const data = { Midi: { HITAM: {} } };
    fetchStokWarnaByKode.mockResolvedValue(data);

    const { result } = renderHook(() => useStokWarnaByKodeQuery("D-01-OSK"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchStokWarnaByKode).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
  });

  it("tidak fetch saat kode falsy", () => {
    const { result } = renderHook(() => useStokWarnaByKodeQuery(undefined as never), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchStokWarnaByKode).not.toHaveBeenCalled();
  });

  it("tidak fetch saat options.enabled=false meski kode tersedia", () => {
    const { result } = renderHook(() => useStokWarnaByKodeQuery("D-01-OSK", { enabled: false }), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchStokWarnaByKode).not.toHaveBeenCalled();
  });
});

describe("useProducedByKodeQuery", () => {
  it("memanggil fetchProducedByKode dengan kode saat kode tersedia", async () => {
    const data = { Midi: 14, "Gamis Jumbo": 7 };
    fetchProducedByKode.mockResolvedValue(data);

    const { result } = renderHook(() => useProducedByKodeQuery("D-01-OSK"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchProducedByKode).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
  });

  it("tidak fetch saat kode falsy", () => {
    const { result } = renderHook(() => useProducedByKodeQuery(undefined as never), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchProducedByKode).not.toHaveBeenCalled();
  });
});

describe("useDikirimByKodeQuery", () => {
  it("memanggil fetchDikirimByKode dengan kode saat kode tersedia", async () => {
    const data = { gudang: 4, cideng: 2, tegalgubug: 0, total: 6 };
    fetchDikirimByKode.mockResolvedValue(data);

    const { result } = renderHook(() => useDikirimByKodeQuery("D-01-OSK"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchDikirimByKode).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
  });

  it("tidak fetch saat kode falsy", () => {
    const { result } = renderHook(() => useDikirimByKodeQuery(undefined as never), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchDikirimByKode).not.toHaveBeenCalled();
  });
});

describe("useSalesDetailByKodeQuery", () => {
  it("memanggil fetchSalesDetailByKode dengan kode saat kode tersedia", async () => {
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
    fetchSalesDetailByKode.mockResolvedValue(data);

    const { result } = renderHook(() => useSalesDetailByKodeQuery("D-01-OSK"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchSalesDetailByKode).toHaveBeenCalledWith("D-01-OSK");
    expect(result.current.data).toBe(data);
  });

  it("tidak fetch saat kode falsy", () => {
    const { result } = renderHook(() => useSalesDetailByKodeQuery(undefined as never), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchSalesDetailByKode).not.toHaveBeenCalled();
  });
});

describe("useSaveProductMutation", () => {
  it("memanggil saveProduct, invalidateProducts(), & invalidateQueries stokMap saat sukses", async () => {
    saveProduct.mockResolvedValue({ kode: "D-01-OSK" });
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useSaveProductMutation(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ isEdit: false } as never);
    });

    expect(saveProduct).toHaveBeenCalledWith({ isEdit: false });
    expect(invalidateProductsMock).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: produkKeys.stokMap });
  });
});

describe("useDeleteProductCascadeMutation", () => {
  it("memanggil deleteProductCascade, invalidateProducts(), & invalidateQueries stokMap saat sukses", async () => {
    deleteProductCascade.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useDeleteProductCascadeMutation(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync("D-01-OSK");
    });

    expect(deleteProductCascade).toHaveBeenCalledWith("D-01-OSK");
    expect(invalidateProductsMock).toHaveBeenCalled();
  });
});

describe("useToggleProductDiscontinuedMutation", () => {
  it("memanggil toggleProductDiscontinued, invalidateProducts(), & invalidateQueries stokMap saat sukses", async () => {
    toggleProductDiscontinued.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useToggleProductDiscontinuedMutation(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        kode: "D-01-OSK",
        discontinued: true,
        productMeta: { nama: "Gamis" },
      });
    });

    expect(toggleProductDiscontinued).toHaveBeenCalledWith("D-01-OSK", true, { nama: "Gamis" });
    expect(invalidateProductsMock).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: produkKeys.stokMap });
  });
});

describe("useStokWarnaRowsQuery", () => {
  it("memanggil fetchStokWarnaRows dengan kode+size saat keduanya tersedia", async () => {
    const data = [{ warna: "HITAM", gudang: 5, updated_at: "2026-11-01" }];
    fetchStokWarnaRows.mockResolvedValue(data);

    const { result } = renderHook(() => useStokWarnaRowsQuery("D-01-OSK", "Midi"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchStokWarnaRows).toHaveBeenCalledWith("D-01-OSK", "Midi");
    expect(result.current.data).toBe(data);
  });

  it("tidak fetch saat size belum ada", () => {
    const { result } = renderHook(() => useStokWarnaRowsQuery("D-01-OSK", undefined as never), {
      wrapper: createQueryWrapper(),
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchStokWarnaRows).not.toHaveBeenCalled();
  });

  it("tidak fetch saat options.enabled=false meski kode+size tersedia", () => {
    const { result } = renderHook(
      () => useStokWarnaRowsQuery("D-01-OSK", "Midi", { enabled: false }),
      {
        wrapper: createQueryWrapper(),
      },
    );
    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchStokWarnaRows).not.toHaveBeenCalled();
  });
});

describe("useApplyKoreksiStokMutation", () => {
  it("memanggil applyKoreksiStok & invalidate stokMap + stokWarna + stokWarnaRows kode/size terkait saat sukses", async () => {
    applyKoreksiStok.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const payload = { kode: "D-01-OSK", size: "Midi", rows: [], changes: [] };

    const { result } = renderHook(() => useApplyKoreksiStokMutation(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync(payload);
    });

    expect(applyKoreksiStok).toHaveBeenCalledWith(payload);
    expect(invalidateProductsMock).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: produkKeys.stokMap });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: produkKeys.stokWarna("D-01-OSK") });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: produkKeys.stokWarnaRows("D-01-OSK", "Midi"),
    });
  });
});

describe("useProductBadgesQuery", () => {
  it("keeps badges fresh for 5 minutes so reopening the page does not refresh them again", async () => {
    fetchProductBadges.mockResolvedValue({ "D-01": "terlaris" });
    const client = createTestQueryClient();
    const { result } = renderHook(() => useProductBadgesQuery(), {
      wrapper: createQueryWrapper(client),
    });
    await waitFor(() => expect(result.current.data).toEqual({ "D-01": "terlaris" }));
    const query = client.getQueryCache().find({ queryKey: ["produk", "badges", 30] });
    expect((query!.options as any).staleTime).toBe(5 * 60_000);
  });
});

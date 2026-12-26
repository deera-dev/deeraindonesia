import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({ supabase: {} }));

const pengirimanQueryState = {
  data: undefined as unknown,
  isLoading: false,
  error: null as unknown,
  refetch: vi.fn(),
};
const createMutation = { mutateAsync: vi.fn() };
const updateMutation = { mutateAsync: vi.fn() };
const deleteMutation = { mutateAsync: vi.fn() };

vi.mock("./queries", () => ({
  usePengirimanQuery: () => pengirimanQueryState,
  useCreatePengirimanMutation: () => createMutation,
  useUpdatePengirimanMutation: () => updateMutation,
  useDeletePengirimanMutation: () => deleteMutation,
}));

const { usePengiriman, useCreatePengiriman, useUpdatePengiriman, useDeletePengiriman } =
  await import("./hooks");

beforeEach(() => {
  pengirimanQueryState.data = undefined;
  pengirimanQueryState.isLoading = false;
  pengirimanQueryState.error = null;
  createMutation.mutateAsync.mockReset();
  updateMutation.mutateAsync.mockReset();
  deleteMutation.mutateAsync.mockReset();
});

describe("usePengiriman", () => {
  it("fallback ke array kosong saat data undefined", () => {
    const { result } = renderHook(() => usePengiriman());
    expect(result.current.pengirimanList).toEqual([]);
    expect(result.current.reload).toBe(pengirimanQueryState.refetch);
  });

  it("mengembalikan data pengiriman saat tersedia", () => {
    pengirimanQueryState.data = [{ id: "pg1" }];
    pengirimanQueryState.isLoading = true;
    const { result } = renderHook(() => usePengiriman("2026-08-01", "2026-08-31"));
    expect(result.current.pengirimanList).toEqual([{ id: "pg1" }]);
    expect(result.current.loading).toBe(true);
  });
});

describe("useCreatePengiriman", () => {
  it("memanggil mutateAsync dengan payload yang sama", async () => {
    const { result } = renderHook(() => useCreatePengiriman());
    const payload = { tanggal: "2026-08-24", namaPenerima: "Budi" };

    await result.current(payload as never);

    expect(createMutation.mutateAsync).toHaveBeenCalledWith(payload);
  });
});

describe("useUpdatePengiriman", () => {
  it("memanggil mutateAsync dengan pengiriman & payload", async () => {
    const { result } = renderHook(() => useUpdatePengiriman());
    const pengiriman = { id: "pg1" };
    const payload = { namaPenerima: "Budi Update" };

    await result.current(pengiriman, payload as never);

    expect(updateMutation.mutateAsync).toHaveBeenCalledWith({ pengiriman, payload });
  });
});

describe("useDeletePengiriman", () => {
  it("memanggil mutateAsync dengan pengiriman", async () => {
    const { result } = renderHook(() => useDeletePengiriman());
    const pengiriman = { id: "pg1" };

    await result.current(pengiriman);

    expect(deleteMutation.mutateAsync).toHaveBeenCalledWith(pengiriman);
  });
});

import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestQueryClient } from "../../../../../test/helpers/queryClient";

const fetchBenarkanStokData = vi.fn();
const applyBenarkanStokMassal = vi.fn();
vi.mock("./api", () => ({
  fetchBenarkanStokData: (...a) => fetchBenarkanStokData(...a),
  applyBenarkanStokMassal: (...a) => applyBenarkanStokMassal(...a),
}));

const invalidateProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => invalidateProductsMock,
}));

const { benarkanStokKeys, useBenarkanStokDataQuery, useApplyBenarkanStokMassalMutation } =
  await import("./queries");

function wrapperWith(qc) {
  return ({ children }) => createElement(QueryClientProvider, { client: qc }, children);
}

beforeEach(() => {
  fetchBenarkanStokData.mockReset();
  applyBenarkanStokMassal.mockReset();
  invalidateProductsMock.mockReset();
});

describe("useBenarkanStokDataQuery", () => {
  it("memanggil fetchBenarkanStokData", async () => {
    fetchBenarkanStokData.mockResolvedValue({ products: [] });
    const { result } = renderHook(() => useBenarkanStokDataQuery(), {
      wrapper: wrapperWith(createTestQueryClient()),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ products: [] });
  });
});

describe("useApplyBenarkanStokMassalMutation", () => {
  it("meneruskan items & onProgress, lalu invalidate data produk, stok opname, dan daftar ini", async () => {
    applyBenarkanStokMassal.mockResolvedValue([{ status: "berhasil" }]);
    const qc = createTestQueryClient();
    const spy = vi.spyOn(qc, "invalidateQueries");
    const { result } = renderHook(() => useApplyBenarkanStokMassalMutation(), {
      wrapper: wrapperWith(qc),
    });
    const onProgress = vi.fn();

    await act(async () => {
      await result.current.mutateAsync({
        items: [{ id: "A|Midi" } as never],
        onProgress,
        hanyaGudang: true,
      });
    });

    expect(applyBenarkanStokMassal).toHaveBeenCalledWith([{ id: "A|Midi" }], onProgress, {
      hanyaGudang: true,
    });
    expect(invalidateProductsMock).toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith({ queryKey: benarkanStokKeys.all });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["produk"] });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["stok-opname"] });
  });
});

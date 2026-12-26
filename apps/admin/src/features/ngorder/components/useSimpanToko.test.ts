import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const geocodeMock = vi.fn();
vi.mock("@deera/shared/lib/geocode", () => ({ geocodeAddressMulti: geocodeMock }));
const createMock = vi.fn();
const updateMock = vi.fn();
const locationMock = vi.fn();
vi.mock("../hooks", () => ({
  buildGeocodeQueries: () => ["Jl. Mawar, Brebes"],
  useCreateTokoMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateTokoMutation: () => ({ mutateAsync: updateMock, isPending: false }),
  useSetTokoLocationMutation: () => ({ mutateAsync: locationMock, isPending: false }),
}));

const { useSimpanToko } = await import("./useSimpanToko");

beforeEach(() => vi.clearAllMocks());

describe("useSimpanToko", () => {
  it("toko baru dengan titik manual menyimpan titiknya", async () => {
    createMock.mockResolvedValue({ id: "t1", lat: null });
    const { result } = renderHook(() => useSimpanToko(null));
    await result.current.simpan({ nama: "A" }, { lat: 1, lng: 2 }, true);
    expect(locationMock).toHaveBeenCalledWith({ id: "t1", lat: 1, lng: 2, source: "manual" });
  });

  it("tanpa titik tapi ada alamat, titik dicari otomatis", async () => {
    updateMock.mockResolvedValue({ id: "t2", lat: null });
    geocodeMock.mockResolvedValue({ lat: 5, lng: 6 });
    const { result } = renderHook(() => useSimpanToko({ id: "t2" } as never));
    await result.current.simpan({ nama: "B", alamat: "Jl. Mawar" }, null, false);
    expect(updateMock).toHaveBeenCalledWith({
      id: "t2",
      patch: { nama: "B", alamat: "Jl. Mawar" },
    });
    expect(locationMock).toHaveBeenCalledWith({ id: "t2", lat: 5, lng: 6, source: "auto" });
  });

  it("pencarian titik gagal tidak menggagalkan simpan", async () => {
    createMock.mockResolvedValue({ id: "t3", lat: null });
    geocodeMock.mockRejectedValue(new Error("x"));
    const { result } = renderHook(() => useSimpanToko(null));
    await expect(result.current.simpan({ nama: "C", alamat: "Jl" }, null, false)).resolves.toEqual({
      id: "t3",
      lat: null,
    });
    expect(locationMock).not.toHaveBeenCalled();
  });
});

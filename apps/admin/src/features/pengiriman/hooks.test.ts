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

const downloadLabel = vi.fn();
vi.mock("./labelPdf", () => ({ downloadLabel: (...a: unknown[]) => downloadLabel(...a) }));

const toast = { success: vi.fn(), warn: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast }));

const {
  usePengiriman,
  useCreatePengiriman,
  useUpdatePengiriman,
  useDeletePengiriman,
  downloadSuratJalan,
} = await import("./hooks");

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

describe("downloadSuratJalan", () => {
  const shipment = { alamat: "JL. CONTOH", no_telp_penerima: "081200000000" } as never;

  beforeEach(() => {
    vi.clearAllMocks();
    downloadLabel.mockResolvedValue("saved");
  });

  it("confirms the download", async () => {
    await downloadSuratJalan(shipment);
    expect(downloadLabel).toHaveBeenCalledWith(shipment);
    expect(toast.success).toHaveBeenCalledWith("Surat jalan diunduh.");
  });

  it("names what is missing on the label", async () => {
    await downloadSuratJalan({ alamat: " ", no_telp_penerima: null } as never);
    expect(toast.warn).toHaveBeenCalledWith(
      "Surat jalan diunduh, tapi alamat dan no. telp penerima masih kosong.",
    );
  });

  it("stays quiet when the share sheet is closed", async () => {
    downloadLabel.mockResolvedValue("cancelled");
    await downloadSuratJalan(shipment);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it("asks for a second press when the phone blocked the share sheet", async () => {
    downloadLabel.mockResolvedValue("press-again");
    await downloadSuratJalan(shipment);
    expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("sekali lagi"));
  });

  it("shows an error instead of failing silently", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    downloadLabel.mockRejectedValue(new Error("Failed to fetch"));
    await downloadSuratJalan(shipment);
    expect(toast.error).toHaveBeenCalledWith(
      "Gagal membuat surat jalan. Periksa internet lalu coba lagi.",
    );
  });
});

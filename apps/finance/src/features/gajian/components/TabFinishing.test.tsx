import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
}));
vi.mock("./FinishingForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="finishing-form">
      <button onClick={onClose}>Close</button>
      <button
        onClick={() =>
          onSave({
            items: [{ kode_produk: "D-07-OSK", jumlah: 20 }],
            gajianFinishingId: "gf-1",
          })
        }
      >
        Save
      </button>
      <button
        data-testid="save-zero"
        onClick={() =>
          onSave({
            items: [{ kode_produk: "D-07-OSK", jumlah: 0 }],
            gajianFinishingId: "gf-1",
          })
        }
      >
        Save (jumlah 0)
      </button>
    </div>
  ),
}));
vi.mock("./FinishingStockModal", () => ({
  default: ({ items, gajianFinishingId, onClose }) => (
    <div data-testid="finishing-stock-modal">
      <span>reconcile-items:{items.length}</span>
      <span>gajianFinishingId:{gajianFinishingId}</span>
      <button onClick={onClose}>Close reconcile</button>
    </div>
  ),
}));

const DEFAULT_FINISHING_RECORD = {
  id: "f1",
  karyawan_id: "k1",
  total_upah: 250000,
  items: [{ kode_produk: "D-07-OSK", nama_produk: "Gamis Lama", jumlah: 20, kancing_qty: 40 }],
};

const financeKaryawanList = [{ id: "k1", nama: "Siti Finishing", tim: "finishing" }];

const mockDeleteFinishing = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useFinishing: vi.fn(() => ({ record: DEFAULT_FINISHING_RECORD, loading: false })),
  useDeleteFinishing: vi.fn(() => mockDeleteFinishing),
}));

import { useFinishing } from "../hooks";
import TabFinishing from "./TabFinishing";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useFinishing).mockReturnValue({
    record: DEFAULT_FINISHING_RECORD as never,
    loading: false,
  });
  mockDeleteFinishing.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("TabFinishing", () => {
  it("shows who did it and keeps the pay in view", () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText("Siti Finishing")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Rp250000");
  });

  it("shows loading state", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({ record: null, loading: true });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows no data state when record is null", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({ record: null, loading: false });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText("Belum ada data finishing.")).toBeInTheDocument();
  });

  it("shows + Input Finishing when no record", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({ record: null, loading: false });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText("+ Input Finishing")).toBeInTheDocument();
  });

  it("renders record data when exists", () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getByText("20 pcs, 40 kancing")).toBeInTheDocument();
    expect(screen.queryByText(/Gamis Lama/)).not.toBeInTheDocument();
  });

  it("menampilkan info lubang kalau pakai_lubang aktif & lubang_qty > 0", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({
      record: {
        id: "f1",
        total_upah: 250000,
        items: [
          {
            kode_produk: "D-07-OSK",
            jumlah: 20,
            kancing_qty: 40,
            pakai_lubang: true,
            lubang_qty: 20,
          },
        ],
      } as never,
      loading: false,
    });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByText(/20 lubang/)).toBeInTheDocument();
  });

  it("TIDAK menampilkan info lubang kalau pakai_lubang false, walau lubang_qty ada nilainya", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({
      record: {
        id: "f1",
        total_upah: 250000,
        items: [
          {
            kode_produk: "D-07-OSK",
            jumlah: 20,
            kancing_qty: 40,
            pakai_lubang: false,
            lubang_qty: 20,
          },
        ],
      } as never,
      loading: false,
    });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.queryByText(/lubang/)).not.toBeInTheDocument();
  });

  it("opens form on a tap on the row", () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByText("Ubah"));
    expect(screen.getByTestId("finishing-form")).toBeInTheDocument();
  });

  it("calls deleteFinishing on Hapus with confirm", async () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Menu Siti Finishing" }));
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(mockDeleteFinishing).toHaveBeenCalledWith("f1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDeleteFinishing.mockRejectedValueOnce(new Error("DB error"));
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Menu Siti Finishing" }));
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(mockDeleteFinishing).toHaveBeenCalledWith("f1"));
    expect(mockToast.error).toHaveBeenCalledWith("Data finishing belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does not delete when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Menu Siti Finishing" }));
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockDeleteFinishing).not.toHaveBeenCalled();
  });

  it("opens form on + Input Finishing click", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({ record: null, loading: false });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByText("+ Input Finishing"));
    expect(screen.getByTestId("finishing-form")).toBeInTheDocument();
  });
});

describe("TabFinishing — stok Gudang tidak berubah diam-diam (keputusan F3)", () => {
  it("menyimpan Finishing baru TIDAK membuka jendela stok", () => {
    vi.mocked(useFinishing).mockReturnValue({ record: null, loading: false });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByText("+ Input Finishing"));
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("finishing-form")).not.toBeInTheDocument();
    expect(screen.queryByTestId("finishing-stock-modal")).not.toBeInTheDocument();
  });

  it("menampilkan ringkasan dan tombol jelas untuk memasukkan ke Stok Gudang", () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 kode, 20 pcs");
    expect(screen.getByText("Masukkan ke Stok Gudang")).toBeInTheDocument();
  });

  it("tombol membuka jendela stok dengan item record (jumlah>0) dan id record", () => {
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    fireEvent.click(screen.getByText("Masukkan ke Stok Gudang"));
    expect(screen.getByTestId("finishing-stock-modal")).toBeInTheDocument();
    expect(screen.getByText("reconcile-items:1")).toBeInTheDocument();
    expect(screen.getByText("gajianFinishingId:f1")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Close reconcile"));
    expect(screen.queryByTestId("finishing-stock-modal")).not.toBeInTheDocument();
  });

  it("tombol tidak tampil kalau belum ada record atau semua jumlah 0", () => {
    vi.mocked(useFinishing).mockReturnValueOnce({
      record: { id: "f1", total_upah: 0, items: [{ kode_produk: "D-07-OSK", jumlah: 0 }] } as never,
      loading: false,
    });
    render(<TabFinishing gajianId="g1" karyawanList={financeKaryawanList as never} />);
    expect(screen.queryByText("Masukkan ke Stok Gudang")).toBeNull();
  });
});

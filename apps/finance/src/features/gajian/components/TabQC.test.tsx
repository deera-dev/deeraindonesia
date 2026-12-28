import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", () => ({
  fmtRp: vi.fn((v) => `Rp${v}`),
}));
vi.mock("./TabHeader", () => ({
  default: ({ title, onAdd }) => (
    <div>
      <span>{title}</span>
      {onAdd && <button onClick={onAdd}>+ Tambah</button>}
    </div>
  ),
}));
vi.mock("./EntryCard", () => ({
  default: ({ nama, sub, onEdit, onDelete }) => (
    <div data-testid={`entry-${nama}`}>
      <span>{nama}</span>
      <span>{sub}</span>
      <button onClick={onEdit}>Edit</button>
      <button onClick={onDelete}>Del</button>
    </div>
  ),
}));
vi.mock("./TotalBar", () => ({
  default: ({ label, value }) => (
    <div data-testid="total-bar">
      {label}:{value}
    </div>
  ),
}));
vi.mock("./QCForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="qc-form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));
const mockDeleteQC = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useQC: vi.fn(() => ({
    rows: [
      {
        id: "q1",
        karyawan: { nama: "RINI" },
        kode_produk: "D-07-OSK",
        nama_produk: "Gamis Lama",
        jumlah_pcs: 50,
        total_upah: 75000,
      },
    ],
    loading: false,
  })),
  useDeleteQC: vi.fn(() => mockDeleteQC),
}));

import { useQC } from "../hooks";
import TabQC from "./TabQC";

beforeEach(() => {
  vi.clearAllMocks();
  mockDeleteQC.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("TabQC", () => {
  it("renders Tim QC title", () => {
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    expect(screen.getByText("Tim QC")).toBeInTheDocument();
  });

  it("shows loading state", () => {
    vi.mocked(useQC).mockReturnValueOnce({ rows: [], loading: true });
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("renders entry card", () => {
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    expect(screen.getByTestId("entry-RINI")).toBeInTheDocument();
  });

  it("labels an entry with the product code, not with an old product name", () => {
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    expect(screen.getByText("D-07-OSK · 50 pcs")).toBeInTheDocument();
    expect(screen.queryByText(/Gamis Lama/)).not.toBeInTheDocument();
  });

  it("opens QCForm on + Tambah", () => {
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("+ Tambah"));
    expect(screen.getByTestId("qc-form")).toBeInTheDocument();
  });

  it("calls deleteQC on Del with confirm", async () => {
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeleteQC).toHaveBeenCalledWith("q1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDeleteQC.mockRejectedValueOnce(new Error("DB error"));
    render(<TabQC gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeleteQC).toHaveBeenCalledWith("q1"));
    expect(mockToast.error).toHaveBeenCalledWith("Entri gaji belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });
});

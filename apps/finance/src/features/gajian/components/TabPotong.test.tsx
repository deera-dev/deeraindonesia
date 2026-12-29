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
vi.mock("./EntryCard", () => ({
  default: ({ nama, amount, onEdit, onDelete }) => (
    <div data-testid={`entry-${nama}`}>
      <span>{nama}</span>
      <button onClick={onEdit}>Edit</button>
      <button onClick={onDelete}>Del</button>
    </div>
  ),
}));
vi.mock("./PotongForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="potong-form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));
const mockDeletePotong = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  usePotong: vi.fn(() => ({
    rows: [
      {
        id: "p1",
        karyawan: { nama: "BUDI" },
        qty_potongan: 10,
        tarif_potongan: 4000,
        jumlah_pola: 2,
        jumlah_sampel: 1,
        total_upah: 50000,
      },
    ],
    loading: false,
  })),
  useDeletePotong: vi.fn(() => mockDeletePotong),
}));

import { usePotong } from "../hooks";
import TabPotong from "./TabPotong";

beforeEach(() => {
  vi.clearAllMocks();
  mockDeletePotong.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("TabPotong", () => {
  it("shows loading state", () => {
    vi.mocked(usePotong).mockReturnValueOnce({ rows: [], loading: true });
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty state when no rows", () => {
    vi.mocked(usePotong).mockReturnValueOnce({ rows: [], loading: false });
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    expect(screen.getByText("Belum ada entri.")).toBeInTheDocument();
  });

  it("renders entry cards", () => {
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    expect(screen.getByTestId("entry-BUDI")).toBeInTheDocument();
  });

  it("keeps the team total in view when there are rows", () => {
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Total Tim PotongRp50000");
  });

  it("opens PotongForm on + Tambah", () => {
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("+ Tambah"));
    expect(screen.getByTestId("potong-form")).toBeInTheDocument();
  });

  it("opens edit form on Edit click", () => {
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByTestId("potong-form")).toBeInTheDocument();
  });

  it("calls deletePotong on Del click with confirm", async () => {
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeletePotong).toHaveBeenCalledWith("p1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDeletePotong.mockRejectedValueOnce(new Error("DB error"));
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockDeletePotong).toHaveBeenCalledWith("p1"));
    expect(mockToast.error).toHaveBeenCalledWith("Entri gaji belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does not delete when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<TabPotong gajianId="g1" karyawanList={[]} />);
    fireEvent.click(screen.getByText("Del"));
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockDeletePotong).not.toHaveBeenCalled();
  });
});

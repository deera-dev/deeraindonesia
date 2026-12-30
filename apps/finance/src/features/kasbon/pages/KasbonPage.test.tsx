import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children, title, headerAction }) => (
    <div>
      <h1>{title}</h1>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
}));
vi.mock("../../karyawan/hooks", () => ({
  useKaryawanAktif: vi.fn(() => ({ karyawan: [], loading: false })),
}));
vi.mock("../components/KasbonForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="kasbon-form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));
vi.mock("../components/CicilanModal", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="cicilan-modal">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));
vi.mock("../components/KasbonCard", () => ({
  default: ({ k, onEdit, onCicilan, onDelete, onEditRiwayat }) => (
    <div data-testid={`card-${k.id}`}>
      <span>{k.karyawan?.nama}</span>
      <button onClick={() => onEdit(k)}>Edit</button>
      <button onClick={() => onCicilan(k)}>Cicilan</button>
      <button onClick={() => onDelete(k.id)}>Hapus</button>
      <button onClick={() => onEditRiwayat(k, "tambah", 0, { jumlah: 50000 })}>EditRiwayat</button>
    </div>
  ),
}));
vi.mock("../components/RiwayatEditModal", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="riwayat-edit-modal">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));

const mockDeleteKasbon = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useKasbonList: vi.fn(() => ({
    rows: [
      { id: "kb1", karyawan: { nama: "BUDI" }, status: "belum", sisa: 500000, jumlah: 1000000 },
      { id: "kb2", karyawan: { nama: "ANI" }, status: "lunas", sisa: 0, jumlah: 300000 },
    ],
    loading: false,
  })),
  useDeleteKasbon: vi.fn(() => mockDeleteKasbon),
}));

import { useSearchStore } from "@deera/shared/features/search/store";
import { useKasbonList } from "../hooks";
import KasbonPage from "./KasbonPage";

beforeEach(() => {
  vi.clearAllMocks();
  mockDeleteKasbon.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("KasbonPage — tab status", () => {
  it("shows the status filter as shared tabs, opening on Semua", () => {
    render(<KasbonPage />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.replace(/\d+$/, ""))).toEqual([
      "Semua",
      "Belum Lunas",
      "Lunas",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.click(tabs[2]);
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-selected", "true");
  });
});

describe("KasbonPage", () => {
  it("renders title", () => {
    render(<KasbonPage />);
    expect(screen.getByRole("heading", { name: "Kasbon" })).toBeInTheDocument();
  });

  it("shows loading state", () => {
    vi.mocked(useKasbonList).mockReturnValueOnce({ rows: [], loading: true } as never);
    render(<KasbonPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("opens on every kasbon", () => {
    render(<KasbonPage />);
    expect(screen.getByTestId("card-kb1")).toBeInTheDocument();
    expect(screen.getByTestId("card-kb2")).toBeInTheDocument();
  });

  it.each([
    ["belum", "card-kb1", "card-kb2"],
    ["lunas", "card-kb2", "card-kb1"],
  ])("a link to %s still lands on that tab", (tab, shown, hidden) => {
    useSearchStore.setState({ target: { page: "/kasbon", tab } });
    render(<KasbonPage />);
    expect(screen.getByTestId(shown)).toBeInTheDocument();
    expect(screen.queryByTestId(hidden)).toBeNull();
  });

  it("shows total sisa", () => {
    render(<KasbonPage />);
    expect(screen.getByText("Rp500000")).toBeInTheDocument();
  });

  it("opens KasbonForm on + Kasbon Baru click", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getByText("+ Kasbon Baru"));
    expect(screen.getByTestId("kasbon-form")).toBeInTheDocument();
  });

  it("opens CicilanModal when Cicilan clicked on card", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Cicilan")[0]!);
    expect(screen.getByTestId("cicilan-modal")).toBeInTheDocument();
  });

  it("opens edit form when Edit clicked", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]!);
    expect(screen.getByTestId("kasbon-form")).toBeInTheDocument();
  });

  it("calls deleteKasbon when Hapus confirmed", async () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]!);
    await waitFor(() => expect(mockDeleteKasbon).toHaveBeenCalledWith("kb1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDeleteKasbon.mockRejectedValueOnce(new Error("DB error"));
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]!);
    await waitFor(() => expect(mockDeleteKasbon).toHaveBeenCalledWith("kb1"));
    expect(mockToast.error).toHaveBeenCalledWith("Kasbon belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does not delete when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]!);
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockDeleteKasbon).not.toHaveBeenCalled();
  });
});

describe("KasbonPage — additional coverage", () => {
  it("shows lunas kasbon when filter=lunas", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getByText("Lunas"));
    expect(screen.getByTestId("card-kb2")).toBeInTheDocument();
    expect(screen.queryByTestId("card-kb1")).toBeNull();
  });

  it("shows empty state when no filtered results", () => {
    vi.mocked(useKasbonList).mockReturnValueOnce({ rows: [], loading: false } as never);
    render(<KasbonPage />);
    expect(screen.getByText("Tidak ada kasbon.")).toBeInTheDocument();
  });

  it("KasbonForm onClose (showForm) closes the form", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getByText("+ Kasbon Baru"));
    expect(screen.getByTestId("kasbon-form")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("kasbon-form")).toBeNull();
  });

  it("KasbonForm onSave (showForm) closes the form", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getByText("+ Kasbon Baru"));
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("kasbon-form")).toBeNull();
  });

  it("editTarget KasbonForm onClose closes the edit form", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]!);
    expect(screen.getByTestId("kasbon-form")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("kasbon-form")).toBeNull();
  });

  it("editTarget KasbonForm onSave closes the edit form", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]!);
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("kasbon-form")).toBeNull();
  });

  it("CicilanModal onClose closes the modal", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Cicilan")[0]!);
    expect(screen.getByTestId("cicilan-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("cicilan-modal")).toBeNull();
  });

  it("CicilanModal onSave closes the modal", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("Cicilan")[0]!);
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("cicilan-modal")).toBeNull();
  });

  it("shows Belum Lunas count", () => {
    render(<KasbonPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Sisa dari 1 orangRp500000");
  });
});

describe("KasbonPage — edit riwayat spesifik", () => {
  it("opens RiwayatEditModal when EditRiwayat clicked on card", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("EditRiwayat")[0]!);
    expect(screen.getByTestId("riwayat-edit-modal")).toBeInTheDocument();
  });

  it("RiwayatEditModal onClose closes the modal", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("EditRiwayat")[0]!);
    fireEvent.click(screen.getAllByText("Close")[0]);
    expect(screen.queryByTestId("riwayat-edit-modal")).toBeNull();
  });

  it("RiwayatEditModal onSave closes the modal", () => {
    render(<KasbonPage />);
    fireEvent.click(screen.getAllByText("EditRiwayat")[0]!);
    fireEvent.click(screen.getAllByText("Save")[0]);
    expect(screen.queryByTestId("riwayat-edit-modal")).toBeNull();
  });
});

describe("KasbonPage — sisa || 0 branch (sisa=0 for belum row)", () => {
  it("handles belum row with sisa=0 in totalSisa reduce", () => {
    vi.mocked(useKasbonList).mockReturnValueOnce({
      rows: [
        {
          id: "kb3",
          karyawan: { nama: "CICI" },
          status: "belum",
          sisa: 0,
          jumlah: 200000,
        } as never,
      ],
      loading: false,
    } as never);
    render(<KasbonPage />);
    expect(screen.getByText("Rp0")).toBeInTheDocument();
  });
});

import { localDateStr } from "@deera/shared/lib/bepUtils";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  JAM_3_PAGI_WIB_1_JANUARI,
  restoreClock,
  setWibClock,
} from "../../../../../../test/helpers/wibClock";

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
vi.mock("../../../shared/lib/format", async () => ({
  localDateStr: (await import("@deera/shared/lib/bepUtils")).localDateStr,
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));
vi.mock("../components/PettycashForm", () => ({
  default: ({ onClose, onSave }) => (
    <div data-testid="form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSave}>Save</button>
    </div>
  ),
}));

const CUR_MONTH = localDateStr().slice(0, 7);

const mockDelete = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  usePettycashAll: vi.fn(() => ({
    rows: [
      {
        id: "pc1",
        tanggal: `${CUR_MONTH}-01`,
        jenis: "isi",
        kategori: "ATK",
        keterangan: "isi kas",
        jumlah: 300000,
      },
      {
        id: "pc2",
        tanggal: `${CUR_MONTH}-02`,
        jenis: "keluar",
        kategori: "Operasional",
        keterangan: "beli kertas",
        jumlah: 50000,
      },
    ],
    saldo: 250000,
    loading: false,
    loadError: null,
  })),
  useDeletePettycash: vi.fn(() => mockDelete),
}));

import { usePettycashAll } from "../hooks";
import PettycashPage from "./PettycashPage";

beforeEach(() => {
  vi.clearAllMocks();
  mockDelete.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("PettycashPage", () => {
  it("renders title", () => {
    render(<PettycashPage />);
    expect(screen.getByText("Petty Cash")).toBeInTheDocument();
  });

  it("shows loading state", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [],
      saldo: 0,
      loading: true,
      loadError: null,
    });
    render(<PettycashPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("renders saldo", () => {
    render(<PettycashPage />);
    expect(screen.getByText("Rp250000")).toBeInTheDocument();
  });

  it("renders keterangan rows", () => {
    render(<PettycashPage />);
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
  });

  it("opens form on + Catat click", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("+ Catat"));
    expect(screen.getByTestId("form")).toBeInTheDocument();
  });

  it("closes form on Close", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("+ Catat"));
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("form")).toBeNull();
  });

  it("calls delete and shows success on Hapus confirmed", async () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]);
    expect(screen.getAllByText("Hapus")[0].closest("button")).toHaveClass("aurum-btn--danger");
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("pc1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDelete.mockRejectedValueOnce(new Error("DB error"));
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]);
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("pc1"));
    expect(mockToast.error).toHaveBeenCalledWith("Entri petty cash belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does not delete when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Hapus")[0]);
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockDelete).not.toHaveBeenCalled();
  });
});

describe("PettycashPage — additional branches", () => {
  it("shows loadError message", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [],
      saldo: 0,
      loading: false,
      loadError: "DB error",
    });
    render(<PettycashPage />);
    expect(screen.getByText(/Petty cash belum bisa dimuat/)).toBeInTheDocument();
  });

  it("negative saldo uses red class (renders without crash)", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [],
      saldo: -50000,
      loading: false,
      loadError: null,
    });
    render(<PettycashPage />);
    expect(screen.getByText("Rp-50000")).toBeInTheDocument();
  });

  it("filterBulan onChange updates filter", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Isi Ulang"));
    fireEvent.click(screen.getByText("Pilih bulan"));
    const monthInput = document.querySelector('input[type="month"]')!;
    fireEvent.change(monthInput, { target: { value: "2020-01" } });
    expect(screen.queryByText("isi kas")).toBeNull();
  });

  it("filterJenis click filters by isi", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Isi Ulang"));
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    expect(screen.queryByText("beli kertas")).toBeNull();
  });

  it("filterJenis click filters by keluar", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pengeluaran"));
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
    expect(screen.queryByText("isi kas")).toBeNull();
  });

  it("keterangan=null shows dash", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [
        {
          id: "pc3",
          tanggal: "2026-07-03",
          jenis: "isi",
          kategori: "ATK",
          keterangan: null,
          jumlah: 10000,
        },
      ],
      saldo: 10000,
      loading: false,
      loadError: null,
    });
    render(<PettycashPage />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("clicking Edit sets editTarget and shows form", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]);
    expect(screen.getByTestId("form")).toBeInTheDocument();
  });

  it("editTarget form onClose clears editTarget", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]);
    const closes = screen.getAllByText("Close");
    fireEvent.click(closes[0]);
    expect(screen.queryByTestId("form")).toBeNull();
  });

  it("editTarget form onSave clears editTarget", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getAllByText("Edit")[0]);
    const saves = screen.getAllByText("Save");
    fireEvent.click(saves[0]);
    expect(screen.queryByTestId("form")).toBeNull();
  });

  it("empty filtered state shows empty message", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [],
      saldo: 0,
      loading: false,
      loadError: null,
    });
    render(<PettycashPage />);
    expect(screen.getByText("Tidak ada transaksi petty cash.")).toBeInTheDocument();
  });
});

describe("PettycashPage — periodeIsi/keluar || 0 branch", () => {
  it("covers || 0 fallback in reduce when jumlah=0", () => {
    vi.mocked(usePettycashAll).mockReturnValueOnce({
      rows: [
        {
          id: "pc5",
          tanggal: "2026-07-05",
          jenis: "isi",
          kategori: "ATK",
          keterangan: null,
          jumlah: 0,
        },
        {
          id: "pc6",
          tanggal: "2026-07-06",
          jenis: "keluar",
          kategori: "Ops",
          keterangan: null,
          jumlah: 0,
        },
      ],
      saldo: 0,
      loading: false,
      loadError: null,
    });
    render(<PettycashPage />);
    expect(screen.getAllByText("Rp0").length).toBeGreaterThan(0);
  });
});

describe("PettycashPage — Semua filter reset", () => {
  it("clicking Semua resets filterJenis and shows all rows", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Isi Ulang"));
    expect(screen.queryByText("beli kertas")).toBeNull();
    fireEvent.click(screen.getByText("Semua"));
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
    expect(screen.getByText("isi kas")).toBeInTheDocument();
  });
});

describe("PettycashPage — filter bulan dan jenis saling bebas", () => {
  it("shows the type filter as shared tabs", () => {
    render(<PettycashPage />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Semua",
      "Isi Ulang",
      "Pengeluaran",
    ]);
  });

  it("awalnya tampil semua bulan, jadi transaksi bulan lain tetap muncul", () => {
    render(<PettycashPage />);
    expect(screen.getByText("Semua bulan")).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector('input[type="month"]')).toBeNull();
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
  });

  it("pilih bulan tetap berlaku saat jenis Semua", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pilih bulan"));
    fireEvent.change(document.querySelector('input[type="month"]') as never, {
      target: { value: "2020-01" },
    });
    expect(screen.queryByText("isi kas")).toBeNull();
    expect(screen.queryByText("beli kertas")).toBeNull();
  });

  it("ganti jenis tidak mengubah pilihan bulan", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pilih bulan"));
    fireEvent.change(document.querySelector('input[type="month"]') as never, {
      target: { value: "2020-01" },
    });
    fireEvent.click(screen.getByText("Isi Ulang"));
    fireEvent.click(screen.getByText("Semua"));
    expect((document.querySelector('input[type="month"]') as HTMLInputElement).value).toBe(
      "2020-01",
    );
    expect(screen.getByText("Pilih bulan")).toHaveAttribute("aria-pressed", "true");
  });

  it("kembali ke Semua bulan menampilkan semua transaksi lagi", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pilih bulan"));
    fireEvent.change(document.querySelector('input[type="month"]') as never, {
      target: { value: "2020-01" },
    });
    fireEvent.click(screen.getByText("Semua bulan"));
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
  });

  it("label ringkasan 'semua periode' saat Semua bulan", () => {
    render(<PettycashPage />);
    expect(screen.getByText(/Isi Ulang \(semua periode\)/)).toBeInTheDocument();
    expect(screen.getByText(/Pengeluaran \(semua periode\)/)).toBeInTheDocument();
  });

  it("label ringkasan 'periode ini' saat bulan dipilih", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pilih bulan"));
    expect(screen.getByText(/Isi Ulang \(periode ini\)/)).toBeInTheDocument();
  });
});

describe("PettycashPage — showForm onSave", () => {
  it("showForm onSave closes the form", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("+ Catat"));
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("form")).toBeNull();
  });
});

describe("PettycashPage — filter bulan lokal (WIB)", () => {
  beforeEach(() => setWibClock(JAM_3_PAGI_WIB_1_JANUARI));
  afterEach(() => restoreClock());

  it("jam 03.00 WIB pakai tanggal hari ini, bukan kemarin", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Pilih bulan"));
    expect((document.querySelector('input[type="month"]') as HTMLInputElement).value).toBe(
      "2027-01",
    );
  });
});

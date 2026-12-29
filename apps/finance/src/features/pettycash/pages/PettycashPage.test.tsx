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
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));
vi.mock("../components/PettycashForm", () => ({
  default: ({ onClose, onSave, onDelete, initial, jenis }) => (
    <div data-testid="form" data-id={initial?.id ?? ""} data-jenis={jenis ?? ""}>
      {onDelete && <button onClick={onDelete}>Hapus</button>}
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

const filter = (name: string) => screen.getByRole("button", { name });
function openEntry(title: string) {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Ubah ${title}`) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDelete.mockResolvedValue(undefined);
  mockAskConfirm.mockResolvedValue(true);
});

describe("PettycashPage", () => {
  it("renders title", () => {
    render(<PettycashPage />);
    expect(screen.getByText("Kas")).toBeInTheDocument();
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

  it("opens form on Catat pengeluaran", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Catat pengeluaran"));
    expect(screen.getByTestId("form")).toBeInTheDocument();
  });

  it("closes form on Close", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Catat pengeluaran"));
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("form")).toBeNull();
  });

  it("calls delete and shows success on Hapus confirmed", async () => {
    render(<PettycashPage />);
    openEntry("isi kas");
    fireEvent.click(screen.getByText("Hapus"));
    expect(screen.queryByTestId("form")).toBeNull();
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("pc1"));
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows an error when delete fails", async () => {
    mockDelete.mockRejectedValueOnce(new Error("DB error"));
    render(<PettycashPage />);
    openEntry("isi kas");
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("pc1"));
    expect(mockToast.error).toHaveBeenCalledWith("Entri kas belum terhapus. DB error");
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does not delete when confirm=false", async () => {
    mockAskConfirm.mockResolvedValue(false);
    render(<PettycashPage />);
    openEntry("isi kas");
    fireEvent.click(screen.getByText("Hapus"));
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
    expect(screen.getByText(/Kas belum bisa dimuat/)).toBeInTheDocument();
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

  it("stepping a month back changes the list", () => {
    render(<PettycashPage />);
    fireEvent.click(filter("Isi saldo"));
    fireEvent.click(screen.getByText("Per bulan"));
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    fireEvent.click(filter("Bulan sebelumnya"));
    expect(screen.queryByText("isi kas")).toBeNull();
  });

  it("filterJenis click filters by isi", () => {
    render(<PettycashPage />);
    fireEvent.click(filter("Isi saldo"));
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    expect(screen.queryByText("beli kertas")).toBeNull();
  });

  it("filterJenis click filters by keluar", () => {
    render(<PettycashPage />);
    fireEvent.click(filter("Keluar"));
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
    expect(screen.queryByText("isi kas")).toBeNull();
  });

  it("keterangan=null shows the category as title", () => {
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
    expect(screen.getByText("ATK")).toBeInTheDocument();
  });

  it("a tap on a row opens that entry", () => {
    render(<PettycashPage />);
    openEntry("beli kertas");
    expect(screen.getByTestId("form")).toHaveAttribute("data-id", "pc2");
  });

  it("editTarget form onClose clears editTarget", () => {
    render(<PettycashPage />);
    openEntry("beli kertas");
    const closes = screen.getAllByText("Close");
    fireEvent.click(closes[0]);
    expect(screen.queryByTestId("form")).toBeNull();
  });

  it("editTarget form onSave clears editTarget", () => {
    render(<PettycashPage />);
    openEntry("beli kertas");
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
    expect(screen.getByText("Tidak ada transaksi kas.")).toBeInTheDocument();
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
    fireEvent.click(filter("Isi saldo"));
    expect(screen.queryByText("beli kertas")).toBeNull();
    fireEvent.click(filter("Semua"));
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
    expect(screen.getByText("isi kas")).toBeInTheDocument();
  });
});

describe("PettycashPage — filter bulan dan jenis saling bebas", () => {
  const goBack = () => {
    fireEvent.click(screen.getByText("Per bulan"));
    fireEvent.click(filter("Bulan sebelumnya"));
  };

  it("shows the type filter as chips, Semua chosen", () => {
    render(<PettycashPage />);
    const chips = screen.getByRole("group", { name: "Jenis transaksi" }).querySelectorAll("button");
    expect([...chips].map((t) => t.textContent)).toEqual(["Semua", "Keluar", "Isi saldo"]);
    expect(chips[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("awalnya tampil semua bulan, jadi transaksi bulan lain tetap muncul", () => {
    render(<PettycashPage />);
    expect(screen.getByText("Semua bulan")).toBeInTheDocument();
    expect(screen.getByText("isi kas")).toBeInTheDocument();
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
  });

  it("pilih bulan tetap berlaku saat jenis Semua", () => {
    render(<PettycashPage />);
    goBack();
    expect(screen.queryByText("isi kas")).toBeNull();
    expect(screen.queryByText("beli kertas")).toBeNull();
  });

  it("ganti jenis tidak mengubah pilihan bulan", () => {
    render(<PettycashPage />);
    goBack();
    fireEvent.click(filter("Isi saldo"));
    fireEvent.click(screen.getByRole("button", { name: "Semua", pressed: false }));
    expect(screen.queryByText("Semua bulan")).toBeNull();
    expect(screen.queryByText("isi kas")).toBeNull();
  });

  it("kembali ke semua bulan menampilkan semua transaksi lagi", () => {
    render(<PettycashPage />);
    goBack();
    fireEvent.click(screen.getAllByRole("button", { name: "Semua" })[0]);
    expect(screen.getByText("beli kertas")).toBeInTheDocument();
  });

  it("tidak bisa maju ke bulan yang belum ada", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Per bulan"));
    expect(filter("Bulan berikutnya")).toBeDisabled();
  });

  it("satu baris angka bulan ini di bawah saldo", () => {
    render(<PettycashPage />);
    expect(screen.getByText(/keluar Rp50000, isi Rp300000$/)).toBeInTheDocument();
  });
});

describe("PettycashPage: daftar per hari", () => {
  it("puts the newest day on top with the total of that day", () => {
    render(<PettycashPage />);
    const days = screen.getAllByRole("heading", { level: 2 });
    expect(days).toHaveLength(2);
    expect(days[0].parentElement).toHaveTextContent("−Rp50000");
    expect(days[1].parentElement).toHaveTextContent("+Rp300000");
  });

  it("tops up from the bottom bar and shares from the header, without a menu", () => {
    render(<PettycashPage />);
    expect(screen.queryByRole("button", { name: "Menu lainnya" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+ Isi saldo" }));
    expect(screen.getByTestId("form")).toHaveAttribute("data-jenis", "isi");
    fireEvent.click(screen.getByRole("button", { name: "Bagikan" }));
    expect(screen.getByText("Bagikan laporan kas")).toBeInTheDocument();
  });
});

describe("PettycashPage — showForm onSave", () => {
  it("showForm onSave closes the form", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Catat pengeluaran"));
    fireEvent.click(screen.getByText("Save"));
    expect(screen.queryByTestId("form")).toBeNull();
  });
});

describe("PettycashPage — filter bulan lokal (WIB)", () => {
  beforeEach(() => setWibClock(JAM_3_PAGI_WIB_1_JANUARI));
  afterEach(() => restoreClock());

  it("jam 03.00 WIB pakai tanggal hari ini, bukan kemarin", () => {
    render(<PettycashPage />);
    fireEvent.click(screen.getByText("Per bulan"));
    expect(screen.getByText("Januari 2027")).toBeInTheDocument();
  });
});

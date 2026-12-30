import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({
  useSalesByPelanggan: vi.fn(),
  useSalesByBuyerName: vi.fn(() => ({ sales: [], loading: false, error: null, reload: vi.fn() })),
}));
vi.mock("../../penjualan", () => ({
  useCreateReturs: vi.fn(() => vi.fn().mockResolvedValue(1)),
  useUpdateSale: vi.fn(() => vi.fn().mockResolvedValue(undefined)),
  loadSaleForEdit: vi.fn(),
}));
vi.mock("../../daftar-penjualan/components/EditSaleModal", () => ({
  default: ({ sale, onSave }) => (
    <button data-testid="save-edit" onClick={() => onSave({ ...sale, discount: 5000 })}>
      {sale.supabase_id}
    </button>
  ),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: { gudang: "Gudang" },
  getMarketLabel: (l) => (l === "gudang" ? "Gudang" : l),
}));
vi.mock("../../daftar-penjualan/components/ReturModal", () => ({
  default: ({ onConfirm, onClose }) => (
    <div data-testid="retur-modal">
      <button
        onClick={() => onConfirm([{ items: [{ kode: "D-01", qty: 1 }], total: 50000 }])}
        data-testid="confirm-retur"
      >
        Konfirmasi
      </button>
      <button onClick={onClose} data-testid="close-retur">
        Tutup
      </button>
    </div>
  ),
}));
vi.mock("../../foto-cantik", () => ({
  FotoCantikModal: () => <div data-testid="foto-modal" />,
}));
vi.mock("../../surat-jalan", () => ({
  SuratJalanModal: () => <div data-testid="surat-jalan-modal" />,
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("../../../shared/components/Struk", () => ({
  default: ({ sale, onClose }) =>
    sale ? (
      <div data-testid="struk-modal" data-total={sale.total}>
        <button onClick={onClose} data-testid="close-struk">
          Tutup Struk
        </button>
      </div>
    ) : null,
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { loadSaleForEdit, type ReturPart, useCreateReturs, useUpdateSale } from "../../penjualan";
import { useSalesByBuyerName, useSalesByPelanggan } from "../hooks";
import PelangganRiwayatModal from "./PelangganRiwayatModal";

const pelanggan = { id: "p1", nama: "BUDI", no_hp: "081234" };

const sale1 = {
  id: "s1",
  date: "2026-08-01",
  created_at: "2026-08-01T10:00:00Z",
  type: "sale",
  location: "gudang",
  total: 150000,
  discount: 0,
  buyer_name: "BUDI",
  buyer_hp: "081234",
  created_by_name: "KASIR1",
  items: [{ kode: "D-07-OSK", size: "Midi", harga: 150000, hpp: 80000, qty: 1 }],
  stok_adjustments: [],
};

function detailDialog() {
  return screen.getByRole("dialog", { name: /Detail/ });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useSalesByPelanggan).mockReturnValue({
    sales: [sale1 as never],
    loading: false,
    error: null,
    reload: vi.fn(),
  });
});

describe("PelangganRiwayatModal", () => {
  it("shows loading state", () => {
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [],
      loading: true,
      error: null,
      reload: vi.fn(),
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.getByText("Memuat riwayat...")).toBeInTheDocument();
  });

  it("shows error state with a retry button", () => {
    const reload = vi.fn();
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [],
      loading: false,
      error: new Error("fail"),
      reload,
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.getByText(/Riwayat belum bisa dimuat/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Coba lagi/i }));
    expect(reload).toHaveBeenCalled();
  });

  it("shows empty state when no sales", () => {
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.getByText(/Belum ada belanja yang tercatat/)).toBeInTheDocument();
  });

  it("shows the customer, a call link and one row per sale with its date", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "BUDI" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "081234" })).toHaveAttribute("href", "tel:081234");
    expect(screen.getByText(/1 transaksi · total belanja Rp 150\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Agu 2026/)).toBeInTheDocument();
    expect(screen.getByText(/1 pcs · Gudang/)).toBeInTheDocument();
  });

  it("opens the struk straight from the row", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Struk" }));
    expect(screen.getByTestId("struk-modal")).toBeInTheDocument();
  });

  it("opens the same transaction detail as the Penjualan page, without Hapus", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    const dialog = detailDialog();
    expect(within(dialog).getByText("D-07-OSK")).toBeInTheDocument();
    for (const name of ["Struk", "Kirim Foto", "Surat Jalan", "Ubah", "Retur"]) {
      expect(within(dialog).getByRole("button", { name })).toBeInTheDocument();
    }
    expect(within(dialog).queryByRole("button", { name: "Hapus" })).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Riwayat belanja" }),
    ).not.toBeInTheDocument();
  });

  function openEdit() {
    const reload = vi.fn();
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [sale1 as never],
      loading: false,
      error: null,
      reload,
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Ubah" }));
    return reload;
  }

  it("edits the newest copy of the sale, then reloads", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSale).mockReturnValue(save);
    const fresh = { ...sale1, id: 7, supabase_id: "s1" };
    vi.mocked(loadSaleForEdit).mockResolvedValue(fresh as never);
    const reload = openEdit();
    expect(screen.getByText("Memuat transaksi...")).toBeInTheDocument();
    fireEvent.click(await screen.findByTestId("save-edit"));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Perubahan transaksi disimpan."),
    );
    expect(loadSaleForEdit).toHaveBeenCalledWith(sale1);
    expect(save).toHaveBeenCalledWith({ ...fresh, discount: 5000 });
    expect(reload).toHaveBeenCalled();
    expect(screen.queryByTestId("save-edit")).not.toBeInTheDocument();
  });

  it("does not open the edit when the sale is gone or there is no internet", async () => {
    vi.mocked(loadSaleForEdit).mockResolvedValueOnce(null);
    const reload = openEdit();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Transaksi ini sudah dihapus."));
    expect(reload).toHaveBeenCalled();
    vi.mocked(loadSaleForEdit).mockRejectedValueOnce(new Error("Failed to fetch"));
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Ubah" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Gagal membuka transaksi. Periksa internet lalu coba lagi.",
      ),
    );
    expect(screen.queryByTestId("save-edit")).not.toBeInTheDocument();
    expect(screen.queryByText("Memuat transaksi...")).not.toBeInTheDocument();
  });

  it("stays closed when the cashier closes it while the sale is loading", async () => {
    let answer: (sale: never) => void = () => {};
    vi.mocked(loadSaleForEdit).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    openEdit();
    const loading = screen.getByRole("dialog", { name: "Ubah Transaksi" });
    fireEvent.click(within(loading).getByRole("button", { name: "Tutup" }));
    await act(async () => answer({ ...sale1, supabase_id: "s1" } as never));
    expect(screen.queryByTestId("save-edit")).not.toBeInTheDocument();
  });

  it("only offers Struk for a retur", () => {
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [{ ...sale1, type: "retur" } as never],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    const dialog = detailDialog();
    expect(within(dialog).getByRole("button", { name: "Struk" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Retur" })).not.toBeInTheDocument();
  });

  it("opens Kirim Foto and Surat Jalan from the detail", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Kirim Foto" }));
    expect(screen.getByTestId("foto-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Surat Jalan" }));
    expect(screen.getByTestId("surat-jalan-modal")).toBeInTheDocument();
  });

  it("records a retur from the detail and reloads", async () => {
    const reload = vi.fn();
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [sale1 as never],
      loading: false,
      error: null,
      reload,
    });
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Retur" }));
    fireEvent.click(screen.getByTestId("confirm-retur"));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Retur dicatat, stok sudah kembali."),
    );
    expect(reload).toHaveBeenCalled();
    expect(screen.queryByTestId("retur-modal")).not.toBeInTheDocument();
  });

  it("shows error toast when retur confirm fails", async () => {
    vi.mocked(useCreateReturs).mockReturnValue(vi.fn().mockRejectedValue(new Error("stok gagal")));
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Agu 2026/ }));
    fireEvent.click(within(detailDialog()).getByRole("button", { name: "Retur" }));
    fireEvent.click(screen.getByTestId("confirm-retur"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Gagal mencatat retur")),
    );
  });

  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("PelangganRiwayatModal — transaksi yang sudah diretur", () => {
  const saleWarna = {
    ...sale1,
    id: "s9",
    client_ref: "ref-9",
    pelanggan_id: "p1",
    total: 440000,
    items: [
      { kode: "D-093-ZAH", size: "Midi", harga: 220000, warna: [{ nama: "COKLAT TUA", qty: 2 }] },
    ],
  };
  const retur = {
    ...sale1,
    id: "r9",
    type: "retur",
    date: "2026-08-05",
    created_at: "2026-08-05T10:00:00Z",
    pelanggan_id: null,
    total: 220000,
    items: [
      { kode: "D-093-ZAH", size: "Midi", harga: 220000, warna: [{ nama: "COKLAT TUA", qty: 1 }] },
    ],
  };

  beforeEach(() => {
    vi.mocked(useSalesByPelanggan).mockReturnValue({
      sales: [retur as never, saleWarna as never],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
  });

  it("asks the hook for the name too, so returs saved without pelanggan are found", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(useSalesByPelanggan).toHaveBeenCalledWith("p1", "BUDI");
  });

  it("shows totals after retur, and where the retur came from", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.getByText(/Diretur 1 pcs/)).toBeInTheDocument();
    expect(screen.getByText(/Retur dari transaksi 01 Agustus 2026/)).toBeInTheDocument();
    expect(screen.getByText(/2 transaksi · total belanja Rp 220\.000/)).toBeInTheDocument();
  });

  it("shows the quantity after retur in the detail", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("button", { name: /Agu 2026/ })[1]);
    const dialog = detailDialog();
    expect(within(dialog).getByText(/1 pcs × Rp 220\.000/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/2 pcs × Rp 220\.000/)).not.toBeInTheDocument();
  });

  it("opens the struk with the total after retur", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Struk" })[1]);
    expect(screen.getByTestId("struk-modal")).toHaveAttribute("data-total", "220000");
  });
});

describe("PelangganRiwayatModal — buyer belum terdaftar (tanpa id)", () => {
  const buyer = { nama: "HJ MIMI TEGAL" };

  it("uses useSalesByBuyerName (not useSalesByPelanggan) when pelanggan has no id", () => {
    render(<PelangganRiwayatModal pelanggan={buyer} onClose={vi.fn()} />);
    expect(useSalesByBuyerName).toHaveBeenCalledWith("HJ MIMI TEGAL");
    expect(useSalesByPelanggan).toHaveBeenCalledWith(null, null);
  });

  it("says the customer is not registered yet", () => {
    render(<PelangganRiwayatModal pelanggan={buyer} onClose={vi.fn()} />);
    expect(screen.getByText(/Belum terdaftar/)).toBeInTheDocument();
  });

  it("does not say so for a registered pelanggan", () => {
    render(<PelangganRiwayatModal pelanggan={pelanggan} onClose={vi.fn()} />);
    expect(screen.queryByText(/Belum terdaftar/)).not.toBeInTheDocument();
  });

  it("renders sales returned by useSalesByBuyerName", () => {
    vi.mocked(useSalesByBuyerName).mockReturnValue({
      sales: [{ ...sale1, id: "s9", buyer_name: "HJ MIMI TEGAL" } as never],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
    render(<PelangganRiwayatModal pelanggan={buyer} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "HJ MIMI TEGAL" })).toBeInTheDocument();
    expect(screen.getByText(/1 pcs · Gudang/)).toBeInTheDocument();
  });
});

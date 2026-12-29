import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useKeepOrdersQueryMock, kirimKeepMock, batalkanKeepMock, payKeepMock } = vi.hoisted(() => ({
  useKeepOrdersQueryMock: vi.fn(),
  kirimKeepMock: vi.fn(),
  batalkanKeepMock: vi.fn(),
  payKeepMock: vi.fn(),
}));

vi.mock("@deera/shared/lib/marketDay", () => {
  const LOCATION_LABELS = { cideng: "Cideng", gudang: "Gudang" };
  return {
    LOCATIONS: ["gudang", "cideng", "tegalgubug"],
    LOCATION_LABELS,
    getMarketLabel: (loc) => LOCATION_LABELS[loc] ?? loc,
  };
});
vi.mock("../../../shared/components/Struk", () => ({
  default: ({ onClose }) => (
    <div data-testid="struk">
      <button onClick={onClose}>Tutup Struk</button>
    </div>
  ),
}));
vi.mock("../hooks", async () => ({
  groupKeeps: (await vi.importActual<typeof import("../utils")>("../utils")).groupKeeps,
  useKeepOrdersQuery: () => useKeepOrdersQueryMock(),
  useKeepFulfillment: () => ({
    kirimKeep: kirimKeepMock,
    batalkanKeep: batalkanKeepMock,
    processingId: null,
  }),
  usePayKeep: () => ({ payKeep: payKeepMock, payingId: null }),
  buildKeepStruk: (k) => ({ ...k, struk: true }),
  keepPcs: (items) => items.reduce((s, i) => s + (i.qty ?? 0), 0),
  fmtKeepTanggal: () => "5 Okt",
}));

import KeepListModal from "./KeepListModal";

const aktifKeep = {
  id: "k1",
  buyer_name: "BUDI",
  date: "2026-10-05",
  total: 200000,
  location: "cideng",
  status: "aktif",
  items: [{ kode: "D-01-SFN", qty: 2 }],
};
const terkirimKeep = {
  id: "k2",
  buyer_name: "SITI",
  date: "2026-10-06",
  total: 100000,
  location: "gudang",
  status: "terkirim",
  items: [{ kode: "D-02-ZUR", qty: 1 }],
};

function rowOf(name) {
  return screen.getByText(name).closest("article");
}

function pickFromMenu(name, label) {
  fireEvent.click(screen.getByRole("button", { name: `Menu lainnya ${name}` }));
  fireEvent.click(screen.getByRole("menuitem", { name: label }));
}

function menuOf(name) {
  fireEvent.click(screen.getByRole("button", { name: `Menu lainnya ${name}` }));
  return screen.getAllByRole("menuitem").map((el) => el.textContent);
}

beforeEach(() => {
  vi.clearAllMocks();
  useKeepOrdersQueryMock.mockReturnValue({
    data: [aktifKeep, terkirimKeep],
    isLoading: false,
    isError: false,
  });
});

describe("KeepListModal — window", () => {
  it("shows the number of unpaid keeps in the title and closes with Tutup", () => {
    const onClose = vi.fn();
    render(<KeepListModal onClose={onClose} onEdit={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Keep belum dibayar (2)" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("KeepListModal — status aktif vs terkirim", () => {
  it("keep aktif: di kelompok Belum dikirim, satu tombol Tandai Dikirim, sisanya di menu", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    const row = rowOf("BUDI");
    const group = screen.getByRole("heading", { name: "Belum dikirim" }).closest("section");
    expect(group).toContainElement(row as never);
    expect(within(row as never).getByText("Tandai Dikirim")).toBeInTheDocument();
    expect(within(row as never).queryByText("Terima Bayar")).not.toBeInTheDocument();
    expect(menuOf("BUDI")).toEqual(["Edit", "Struk", "Batalkan"]);
  });

  it("keep terkirim: di kelompok Menunggu bayar, satu tombol Terima Bayar, tanpa Edit", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    const row = rowOf("SITI");
    const group = screen.getByRole("heading", { name: "Menunggu bayar" }).closest("section");
    expect(group).toContainElement(row as never);
    expect(within(row as never).getByText("Terima Bayar")).toBeInTheDocument();
    expect(within(row as never).queryByText("Tandai Dikirim")).not.toBeInTheDocument();
    expect(menuOf("SITI")).toEqual(["Struk", "Batalkan"]);
  });

  it("tanpa onEdit (halaman Penjualan) menu tidak punya Edit", () => {
    render(<KeepListModal onClose={vi.fn()} />);
    expect(menuOf("BUDI")).toEqual(["Struk", "Batalkan"]);
  });

  it("menampilkan kode, dan tap barisnya membuka struk", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    expect(within(rowOf("BUDI") as never).getByText("D-01-SFN")).toBeInTheDocument();
    fireEvent.click(screen.getByText("BUDI"));
    expect(screen.getByTestId("struk")).toBeInTheDocument();
  });

  it("Edit: keranjang kosong langsung, keranjang berisi tanya dulu", () => {
    const onEdit = vi.fn();
    const { rerender } = render(<KeepListModal onClose={vi.fn()} onEdit={onEdit} />);
    pickFromMenu("BUDI", "Edit");
    expect(onEdit).toHaveBeenCalledWith(aktifKeep);
    onEdit.mockClear();
    rerender(<KeepListModal onClose={vi.fn()} onEdit={onEdit} cartHasItems />);
    pickFromMenu("BUDI", "Edit");
    expect(onEdit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Ya, Ubah"));
    expect(onEdit).toHaveBeenCalledWith(aktifKeep);
  });

  it("klik Tandai Dikirim -> konfirmasi -> Ya, Kirim -> panggil kirimKeep dgn keep itu", async () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    fireEvent.click(within(rowOf("BUDI") as never).getByText("Tandai Dikirim"));
    expect(await screen.findByText(/Stok langsung berkurang/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ya, Kirim"));
    await waitFor(() => expect(kirimKeepMock).toHaveBeenCalledWith(aktifKeep));
  });

  it("klik Terima Bayar (keep terkirim) -> konfirmasi -> Ya, Bayar -> panggil payKeep, tampilkan struk", async () => {
    payKeepMock.mockResolvedValue({ struk: true });
    const onPaid = vi.fn();
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} onPaid={onPaid} />);
    fireEvent.click(within(rowOf("SITI") as never).getByText("Terima Bayar"));
    expect(await screen.findByText(/^Bayar Rp/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ya, Bayar"));
    await waitFor(() => expect(payKeepMock).toHaveBeenCalledWith(terkirimKeep));
    await waitFor(() => expect(onPaid).toHaveBeenCalled());
    expect(screen.getByTestId("struk")).toBeInTheDocument();
  });

  it("Batalkan keep aktif -> teks konfirmasi bilang stok tidak berubah", async () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    pickFromMenu("BUDI", "Batalkan");
    expect(await screen.findByText(/Tidak ada stok yang berubah/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ya, Batalkan"));
    await waitFor(() => expect(batalkanKeepMock).toHaveBeenCalledWith(aktifKeep));
  });

  it("Batalkan keep terkirim -> teks konfirmasi bilang stok akan dikembalikan", async () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    pickFromMenu("SITI", "Batalkan");
    expect(await screen.findByText(/akan dikembalikan/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ya, Batalkan"));
    await waitFor(() => expect(batalkanKeepMock).toHaveBeenCalledWith(terkirimKeep));
  });
});

describe("KeepListModal — cari", () => {
  it("kotak cari muncul kalau ada keep; filter by nama pembeli (case-insensitive)", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.getByText("SITI")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Cari pembeli/), {
      target: { value: "siti" },
    });
    expect(screen.queryByText("BUDI")).not.toBeInTheDocument();
    expect(screen.getByText("SITI")).toBeInTheDocument();
  });

  it("filter by kode produk juga cocok", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/Cari pembeli/), {
      target: { value: "d-02-zur" },
    });
    expect(screen.queryByText("BUDI")).not.toBeInTheDocument();
    expect(screen.getByText("SITI")).toBeInTheDocument();
  });

  it("tidak ada yang cocok -> pesan khusus, bukan pesan 'tidak ada keep'", () => {
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/Cari pembeli/), {
      target: { value: "zzz" },
    });
    expect(screen.getByText(/Tidak ada keep yang cocok dengan "zzz"/)).toBeInTheDocument();
  });

  it("list kosong -> kotak cari tidak ditampilkan", () => {
    useKeepOrdersQueryMock.mockReturnValue({ data: [], isLoading: false, isError: false });
    render(<KeepListModal onClose={vi.fn()} onEdit={vi.fn()} />);
    expect(screen.queryByPlaceholderText(/Cari pembeli/)).not.toBeInTheDocument();
    expect(screen.getByText("Tidak ada keep yang belum dibayar.")).toBeInTheDocument();
  });
});

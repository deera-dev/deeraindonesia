import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));

vi.mock("../../../hooks/useProducts", () => ({
  useProducts: vi.fn(() => ({ products: [], loading: false })),
}));

vi.mock("../../kasir/components/BuyerInput", () => ({
  default: ({ value, onChange, disabled }) => (
    <input
      data-testid="buyer-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled ?? false}
    />
  ),
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { useProducts } from "../../../hooks/useProducts";
import EditSaleModal from "./EditSaleModal";

const simpleSale = {
  id: "s1",
  type: "sale",
  location: "gudang",
  buyer_name: "BUDI",
  buyer_hp: "081",
  total: 100000,
  discount: 0,
  items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 2, warna: null }],
};

const warnaSale = {
  id: "s2",
  type: "sale",
  location: "gudang",
  buyer_name: "ANI",
  buyer_hp: "",
  total: 200000,
  discount: 0,
  items: [
    {
      kode: "D-02",
      size: "Gamis",
      harga: 100000,
      hpp: 80000,
      qty: null,
      warna: [
        { nama: "HITAM", qty: 1 },
        { nama: "MERAH", qty: 2 },
      ],
    },
  ],
};

const twoItemSale = {
  ...simpleSale,
  items: [
    { kode: "D-01", size: "Midi", harga: 100000, hpp: 0, qty: 1, warna: null },
    { kode: "D-02", size: "Gamis", harga: 120000, hpp: 0, qty: 1, warna: null },
  ],
};

function fillNote(value = "koreksi") {
  fireEvent.change(screen.getByPlaceholderText(/Contoh:/i), { target: { value } });
}

function addPanel() {
  return within(screen.getByRole("region", { name: "Tambah Produk" }));
}

describe("EditSaleModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useProducts).mockReturnValue({ products: [], loading: false } as never);
  });

  it("renders modal with buyer name input", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByTestId("buyer-input")).toHaveValue("BUDI");
  });

  it("renders item kode and size", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("article", { name: "D-01 Midi" })).toBeInTheDocument();
  });

  it("calls onClose when the Tutup button is clicked", () => {
    const onClose = vi.fn();
    render(<EditSaleModal sale={simpleSale as never} onClose={onClose} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop clicked", () => {
    const onClose = vi.fn();
    render(<EditSaleModal sale={simpleSale as never} onClose={onClose} onSave={vi.fn()} />);
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onSave when Simpan clicked with note", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });

  it("saves a change without a reason", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Diskon (Rp)"), { target: { value: "5.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ discount: 5000, _editNote: "" }),
      ),
    );
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it("does not write an empty edit when nothing changed", () => {
    const onSave = vi.fn();
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    expect(toast.warn).toHaveBeenCalledWith("Belum ada yang diubah.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("shows saving state while onSave is pending", async () => {
    const onSave = vi.fn().mockReturnValue(new Promise(() => {}));
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fillNote();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    });
    expect(screen.getByRole("button", { name: "Simpan Perubahan" })).toBeDisabled();
  });

  it("passes edited note in onSave payload", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fillNote("salah input");
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ _editNote: "salah input" })),
    );
  });

  it("saves the reason picked from the chips, and lets it be unpicked", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Salah harga" }));
    fireEvent.click(screen.getByRole("button", { name: "Ganti barang" }));
    fireEvent.click(screen.getByRole("button", { name: "Salah harga" }));
    expect(screen.getByRole("button", { name: "Ganti barang" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ _editNote: "Ganti barang" })),
    );
  });

  it("keeps the total next to the save button", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("TotalRp 200000");
  });

  it("saves the discount as a plain number", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Diskon (Rp)"), { target: { value: "15.000" } });
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ discount: 15000 })),
    );
  });

  it("never saves a discount above the subtotal", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={onSave} />);
    const subtotal = simpleSale.items.reduce((s, i) => s + i.qty * i.harga, 0);
    fireEvent.change(screen.getByLabelText("Diskon (Rp)"), { target: { value: "999.999.999" } });
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ discount: subtotal })),
    );
  });

  it("allows buyer name change", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const input = screen.getByTestId("buyer-input");
    fireEvent.change(input, { target: { value: "ANI" } });
    expect((input as HTMLInputElement).value).toBe("ANI");
  });

  it("updates buyer HP when phone input changes", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const hpInput = screen.getByPlaceholderText("No HP (opsional)");
    fireEvent.change(hpInput, { target: { value: "08123456789" } });
    expect((hpInput as HTMLInputElement).value).toBe("08123456789");
  });

  it("shows discount row in summary when discount > 0", () => {
    const discountedSale = { ...simpleSale, discount: 10000 };
    render(<EditSaleModal sale={discountedSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("- Rp 10000")).toBeInTheDocument();
  });

  it("does not show discount amount row when discount is 0", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.queryByText(/- Rp/)).not.toBeInTheDocument();
  });

  it("updates discount input", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const discountInput = screen.getByPlaceholderText("0");
    fireEvent.change(discountInput, { target: { value: "5000" } });
    expect((discountInput as HTMLInputElement).value).toBe("5.000");
  });

  it("increments simple item qty with the location's Tambah button", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("2 pcs")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tambah Gudang" }));
    expect(screen.getByText("3 pcs")).toBeInTheDocument();
  });

  it("opens a confirm dialog (not immediate alert) when decrementing the last unit of the only item", () => {
    const sale1 = { ...simpleSale, items: [{ ...simpleSale.items[0], qty: 1 }] };
    render(<EditSaleModal sale={sale1 as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kurangi Gudang" }));
    expect(screen.getByText("Hapus produk?")).toBeInTheDocument();
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
  });

  it("shows a toast and keeps qty after confirming removal of the last unit of the only item", () => {
    const sale1 = { ...simpleSale, items: [{ ...simpleSale.items[0], qty: 1 }] };
    render(<EditSaleModal sale={sale1 as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kurangi Gudang" }));
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("minimal 1 barang"));
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
  });

  it("cancels the confirm dialog without removing anything when Batal clicked", () => {
    const sale1 = { ...simpleSale, items: [{ ...simpleSale.items[0], qty: 1 }] };
    render(<EditSaleModal sale={sale1 as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kurangi Gudang" }));
    expect(screen.getByText("Hapus produk?")).toBeInTheDocument();
    const batalButtons = screen.getAllByRole("button", { name: "Batal" });
    fireEvent.click(batalButtons[batalButtons.length - 1]);
    expect(screen.queryByText("Hapus produk?")).not.toBeInTheDocument();
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
  });

  it("removes simple item entirely when qty decremented to 0 and confirmed (multiple items in sale)", () => {
    render(<EditSaleModal sale={twoItemSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("article", { name: "D-01 Midi" })).toBeInTheDocument();
    const minusButtons = screen.getAllByRole("button", { name: "Kurangi Gudang" });
    fireEvent.click(minusButtons[0]);
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(screen.queryByRole("article", { name: "D-01 Midi" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-02 Gamis" })).toBeInTheDocument();
  });

  it("decrements simple item qty from 2 to 1", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kurangi Gudang" }));
    expect(screen.getByText("1 pcs")).toBeInTheDocument();
  });

  it("opens confirm dialog (does not remove immediately) when Hapus item clicked", () => {
    render(<EditSaleModal sale={twoItemSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getAllByTitle("Hapus item")[0]);
    expect(screen.getByText("Hapus produk?")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-01 Midi" })).toBeInTheDocument();
  });

  it("removes item when Hapus item clicked and confirmed, with multiple items", () => {
    render(<EditSaleModal sale={twoItemSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("article", { name: "D-01 Midi" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-02 Gamis" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByTitle("Hapus item")[0]);
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(screen.queryByRole("article", { name: "D-01 Midi" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-02 Gamis" })).toBeInTheDocument();
  });

  it("shows a toast when confirming removal of the only item", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByTitle("Hapus item"));
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("minimal 1 barang"));
  });

  it("shows harga input when Ubah harga clicked", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    expect(screen.getByDisplayValue("100.000")).toBeInTheDocument();
  });

  it("saves updated harga when ✓ button clicked", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    fireEvent.change(screen.getByDisplayValue("100.000"), { target: { value: "150000" } });
    fireEvent.click(screen.getByText("✓"));
    expect(screen.getByText("Rp 150000 /pcs")).toBeInTheDocument();
  });

  it("saves harga on Enter key press", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    const input = screen.getByDisplayValue("100.000");
    fireEvent.change(input, { target: { value: "90000" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("Rp 90000 /pcs")).toBeInTheDocument();
  });

  it("cancels harga edit on Escape key", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    fireEvent.keyDown(screen.getByDisplayValue("100.000"), { key: "Escape" });
    expect(screen.getByText("Ubah harga")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("100.000")).not.toBeInTheDocument();
  });

  it("cancels harga edit on cancel ✕ button", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    const closeButtons = screen.getAllByText("✕");
    fireEvent.click(closeButtons[closeButtons.length - 1]);
    expect(screen.getByText("Ubah harga")).toBeInTheDocument();
  });

  it("does not update harga when invalid value entered", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah harga"));
    fireEvent.change(screen.getByDisplayValue("100.000"), { target: { value: "" } });
    fireEvent.click(screen.getByText("✓"));
    expect(screen.getByText("Rp 100000 /pcs")).toBeInTheDocument();
  });

  it("renders warna-based item with per-warna labels", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("increments warna qty with the location's Tambah button", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByTestId("warna-row-HITAM")).toHaveTextContent("1 pcs");
    const plusButtons = screen.getAllByRole("button", { name: "Tambah Gudang" });
    fireEvent.click(plusButtons[0]);
    expect(screen.getByTestId("warna-row-HITAM")).toHaveTextContent("2 pcs");
  });

  it("opens confirm dialog when decrementing a warna qty to 0, without removing yet", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const minusButtons = screen.getAllByRole("button", { name: "Kurangi Gudang" });
    fireEvent.click(minusButtons[0]);
    expect(screen.getByText("Hapus warna?")).toBeInTheDocument();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
  });

  it("removes a warna line entirely when its qty is decremented to 0 and confirmed (bug fix: batal pilih warna)", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    const minusButtons = screen.getAllByRole("button", { name: "Kurangi Gudang" });
    fireEvent.click(minusButtons[0]);
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(screen.queryByText("HITAM")).not.toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-02 Gamis" })).toBeInTheDocument();
  });

  it("removes a warna line directly via the trash button (after confirming), without stepping the qty down", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getAllByTitle("Hapus warna ini")[0]);
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(screen.queryByText("HITAM")).not.toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("keeps the warna line when the confirm dialog is cancelled", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getAllByTitle("Hapus warna ini")[0]);
    const batalButtons = screen.getAllByRole("button", { name: "Batal" });
    fireEvent.click(batalButtons[batalButtons.length - 1]);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("removes the whole item when its last remaining warna line is removed and confirmed (multiple items in sale)", () => {
    const saleWithWarnaAndSimple = {
      ...twoItemSale,
      items: [
        {
          kode: "D-02",
          size: "Gamis",
          harga: 100000,
          hpp: 0,
          qty: null,
          warna: [{ nama: "HITAM", qty: 1 }],
        },
        { kode: "D-01", size: "Midi", harga: 100000, hpp: 0, qty: 1, warna: null },
      ],
    };
    render(
      <EditSaleModal sale={saleWithWarnaAndSimple as never} onClose={vi.fn()} onSave={vi.fn()} />,
    );
    expect(screen.getByRole("article", { name: "D-02 Gamis" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByTitle("Hapus warna ini")[0]);
    fireEvent.click(screen.getByText("Ya, Hapus"));
    expect(screen.queryByRole("article", { name: "D-02 Gamis" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "D-01 Midi" })).toBeInTheDocument();
  });

  it("decrements MERAH warna qty from 2 to 1", () => {
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const minusButtons = screen.getAllByRole("button", { name: "Kurangi Gudang" });
    fireEvent.click(minusButtons[1]);
    expect(screen.getByTestId("warna-row-MERAH")).toHaveTextContent("1 pcs");
  });

  it("shows add product panel when + Tambah Produk clicked", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getByPlaceholderText("Cari kode atau bahan...")).toBeInTheDocument();
  });

  it("hides add product panel when Tutup clicked", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.click(screen.getByText("Tutup"));
    expect(screen.queryByText("Tutup")).not.toBeInTheDocument();
    expect(screen.getByText("+ Tambah Produk")).toBeInTheDocument();
  });

  it("shows filtered products in search results", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        { kode: "D-01", hpp: 80000, variants: [] } as never,
        { kode: "D-05", hpp: 90000, variants: [] } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-05" },
    });
    expect(addPanel().getByText("D-05")).toBeInTheDocument();
    expect(addPanel().queryByText("D-01")).not.toBeInTheDocument();
  });

  it("finds products by fabric, and never by or with a product name", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        { kode: "D-01", bahan: "Ceruti", hpp: 80000, variants: [] } as never,
        { kode: "D-05", nama: "Mukena Lama", bahan: "Silk", hpp: 90000, variants: [] } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    const search = screen.getByPlaceholderText("Cari kode atau bahan...");
    fireEvent.change(search, { target: { value: "silk" } });
    expect(addPanel().getByText("D-05")).toBeInTheDocument();
    expect(addPanel().queryByText("D-01")).not.toBeInTheDocument();
    expect(screen.queryByText("Mukena Lama")).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "mukena" } });
    expect(addPanel().queryByText("D-05")).not.toBeInTheDocument();
  });

  it("selects product kode and shows size options", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-03",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-03" },
    });
    fireEvent.click(addPanel().getByText("D-03"));
    expect(addPanel().getByText("Midi")).toBeInTheDocument();
  });

  it("adds new item when + Tambahkan clicked", async () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-03",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-03" },
    });
    fireEvent.click(addPanel().getByText("D-03"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText("+ Tambahkan"));
    await waitFor(() =>
      expect(screen.getByRole("article", { name: "D-03 Midi" })).toBeInTheDocument(),
    );
    expect(screen.queryByPlaceholderText("Cari kode atau bahan...")).not.toBeInTheDocument();
  });

  it("increments qty when adding product that already exists in items", async () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          variants: [{ size: "Midi", harga: 100000 }],
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("2 pcs")).toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-01" },
    });
    fireEvent.click(addPanel().getByText("D-01"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText("+ Tambahkan"));
    await waitFor(() => expect(screen.getByText("3 pcs")).toBeInTheDocument());
  });

  it("merges qty for an existing product into the sale's own location (no cross-location mixing)", async () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          variants: [{ size: "Midi", harga: 100000 }],
          stokByWarna: { Midi: { _: { gudang: 5, cideng: 5 } } },
        } as never,
      ],
      loading: false,
    } as never);
    const cidengSale = {
      ...simpleSale,
      location: "cideng",
      items: [{ ...simpleSale.items[0], breakdown: [{ location: "cideng", qty: 2 }] }],
    };
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={cidengSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-01" },
    });
    fireEvent.click(addPanel().getByText("D-01"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText("+ Tambahkan"));
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const savedItems = onSave.mock.calls[0][0].items;
    expect(savedItems[0].breakdown).toEqual([{ location: "cideng", qty: 3 }]);
  });

  it("resets to product list when size-picker Batal clicked", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-03",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-03" },
    });
    fireEvent.click(addPanel().getByText("D-03"));
    fireEvent.click(addPanel().getByText("Midi"));
    const batalButtons = screen.getAllByRole("button", { name: "Batal" });
    fireEvent.click(batalButtons[0]);
    expect(screen.getByPlaceholderText("Cari kode atau bahan...")).toBeInTheDocument();
    expect(addPanel().getByText("D-03")).toBeInTheDocument();
  });

  it("shows warna picker instead of qty stepper when adding a warna product", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-04",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
          warna: ["HITAM", "MERAH"],
          stokByWarna: { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-04" },
    });
    fireEvent.click(addPanel().getByText("D-04"));
    fireEvent.click(addPanel().getByText("Midi"));
    expect(screen.getByText(/Seri Penuh/)).toBeInTheDocument();
    expect(screen.getByText("5 pcs")).toBeInTheDocument();
  });

  it("disables + Tambahkan for warna product until a color is selected", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-04",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
          warna: ["HITAM", "MERAH"],
          stokByWarna: { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-04" },
    });
    fireEvent.click(addPanel().getByText("D-04"));
    fireEvent.click(addPanel().getByText("Midi"));
    expect(screen.getByText("+ Tambahkan")).toBeDisabled();
  });

  it("adds a new warna item with selected colors and quantities", async () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-04",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
          warna: ["HITAM", "MERAH"],
          stokByWarna: { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 3 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-04" },
    });
    fireEvent.click(addPanel().getByText("D-04"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText("HITAM"));
    fireEvent.click(screen.getByText("+ Tambahkan"));
    await waitFor(() =>
      expect(screen.getByRole("article", { name: "D-04 Midi" })).toBeInTheDocument(),
    );
  });

  it("Seri Penuh selects all in-stock colors, skipping out-of-stock ones", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-04",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
          warna: ["HITAM", "MERAH"],
          stokByWarna: { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 0 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-04" },
    });
    fireEvent.click(addPanel().getByText("D-04"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText(/Seri Penuh/));
    expect(screen.getByText("+ Tambahkan")).not.toBeDisabled();
    expect(screen.getByText("habis")).toBeInTheDocument();
  });

  it("Reset clears selected warna quantities in add panel", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-04",
          hpp: 70000,
          variants: [{ size: "Midi", harga: 100000 }],
          warna: ["HITAM"],
          stokByWarna: { Midi: { HITAM: { gudang: 5 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByPlaceholderText("Cari kode atau bahan..."), {
      target: { value: "D-04" },
    });
    fireEvent.click(addPanel().getByText("D-04"));
    fireEvent.click(addPanel().getByText("Midi"));
    fireEvent.click(screen.getByText("HITAM"));
    expect(screen.getByText("+ Tambahkan")).not.toBeDisabled();
    fireEvent.click(screen.getByText("Reset"));
    expect(screen.getByText("+ Tambahkan")).toBeDisabled();
  });

  it("caps simple item qty + button at original qty + available stock", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          stokByWarna: { Midi: { _: { gudang: 1 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const plusBtn = screen.getByRole("button", { name: "Tambah Gudang" });
    fireEvent.click(plusBtn);
    expect(screen.getByText("3 pcs")).toBeInTheDocument();
    expect(plusBtn).toBeDisabled();
  });

  it("caps warna item qty + button at original qty + available stock", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-02",
          hpp: 80000,
          stokByWarna: { Gamis: { HITAM: { gudang: 0 }, MERAH: { gudang: 1 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const plusButtons = screen.getAllByRole("button", { name: "Tambah Gudang" });
    expect(plusButtons[0]).toBeDisabled();
    expect(plusButtons[1]).not.toBeDisabled();
  });

  it("does not re-raise the ceiling as warna qty is incremented in the session", () => {
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-02",
          hpp: 80000,
          stokByWarna: { Gamis: { HITAM: { gudang: 0 }, MERAH: { gudang: 2 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={warnaSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Tambah Gudang" })[1]);
    expect(screen.getByTestId("warna-row-MERAH")).toHaveTextContent("3 pcs");
    fireEvent.click(screen.getAllByRole("button", { name: "Tambah Gudang" })[1]);
    expect(screen.getByTestId("warna-row-MERAH")).toHaveTextContent("4 pcs");
    expect(screen.getAllByRole("button", { name: "Tambah Gudang" })[1]).toBeDisabled();
  });

  it("does not cap qty when the product is not found in the products list (Infinity fallback)", () => {
    render(<EditSaleModal sale={simpleSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    const plusBtn = screen.getByRole("button", { name: "Tambah Gudang" });
    expect(plusBtn).not.toBeDisabled();
  });

  it("explicit location choice: the sale's own (empty) location offers no buttons, other locations stay pickable", () => {
    const gabunganSale = {
      ...simpleSale,
      location: "cideng",
      items: [
        {
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          hpp: 0,
          qty: 2,
          warna: null,
          breakdown: [{ location: "gudang", qty: 2 }],
        },
      ],
    };
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          stokByWarna: { Midi: { _: { gudang: 5, cideng: 0 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={gabunganSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Tambah Cideng" })).not.toBeInTheDocument();
    const gudangPlus = screen.getByRole("button", { name: "Tambah Gudang" });
    expect(gudangPlus).not.toBeDisabled();
    fireEvent.click(gudangPlus);
    expect(screen.getByText("3 pcs")).toBeInTheDocument();
  });

  it("saves exactly the breakdown the admin picked across locations, no auto-allocation", async () => {
    const gabunganSale = {
      ...simpleSale,
      location: "cideng",
      items: [
        {
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          hpp: 0,
          qty: 2,
          warna: null,
          breakdown: [{ location: "gudang", qty: 2 }],
        },
      ],
    };
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          stokByWarna: { Midi: { _: { gudang: 5, cideng: 0 } } },
        } as never,
      ],
      loading: false,
    } as never);
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={gabunganSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah Gudang" }));
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const savedItems = onSave.mock.calls[0][0].items;
    expect(savedItems[0].breakdown).toEqual([{ location: "gudang", qty: 3 }]);
  });

  it("saves warna breakdown per the location actually picked, not auto-allocated", async () => {
    const gabunganWarnaSale = {
      ...warnaSale,
      location: "cideng",
      items: [
        {
          kode: "D-02",
          size: "Gamis",
          harga: 100000,
          hpp: 0,
          qty: null,
          warna: [
            { nama: "HITAM", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
            { nama: "MERAH", qty: 2, breakdown: [{ location: "gudang", qty: 2 }] },
          ],
        },
      ],
    };
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-02",
          hpp: 80000,
          stokByWarna: {
            Gamis: { HITAM: { gudang: 5, cideng: 0 }, MERAH: { gudang: 5, cideng: 0 } },
          },
        } as never,
      ],
      loading: false,
    } as never);
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={gabunganWarnaSale as never} onClose={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Tambah Gudang" })[0]);
    fillNote();
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const savedItems = onSave.mock.calls[0][0].items;
    const hitam = savedItems[0].warna.find((w) => w.nama === "HITAM");
    const merah = savedItems[0].warna.find((w) => w.nama === "MERAH");
    expect(hitam.breakdown).toEqual([{ location: "gudang", qty: 2 }]);
    expect(merah.breakdown).toEqual([{ location: "gudang", qty: 2 }]);
  });

  it("decrementing one location's qty to 0 keeps the item if another location still has qty", () => {
    const gabunganSale = {
      ...simpleSale,
      location: "cideng",
      items: [
        {
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          hpp: 0,
          qty: 3,
          warna: null,
          breakdown: [
            { location: "cideng", qty: 1 },
            { location: "gudang", qty: 2 },
          ],
        },
      ],
    };
    vi.mocked(useProducts).mockReturnValue({
      products: [
        {
          kode: "D-01",
          hpp: 80000,
          stokByWarna: { Midi: { _: { gudang: 5, cideng: 5 } } },
        } as never,
      ],
      loading: false,
    } as never);
    render(<EditSaleModal sale={gabunganSale as never} onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kurangi Cideng" }));
    expect(screen.queryByText("Hapus produk?")).not.toBeInTheDocument();
    expect(screen.getByText("2 pcs")).toBeInTheDocument();
  });
});

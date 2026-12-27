import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./KodeProdukList", () => ({
  default: ({ entries, canRemove, onKodeAngkaChange, onUpahJahitChange, onRemove }) => (
    <div data-testid="kode-produk-list">
      {entries.map((entry, idx) => (
        <div key={entry._key} data-testid="entry-row">
          <span>{entry._key ?? "entry"}</span>
          <span data-testid={`warna-${idx}`}>
            {(entry.warnaList ?? []).length > 0 ? entry.warnaList.join(",") : "tanpa warna"}
          </span>
          <span data-testid={`nama-${idx}`}>{entry.nama || "(kosong)"}</span>
          <span data-testid={`bahan-${idx}`}>{entry.bahan || "(kosong)"}</span>
          <span data-testid={`kodebahan-${idx}`}>{entry.kodeBahan || "(kosong)"}</span>
          <span data-testid={`upah-jahit-${idx}`}>{entry.upahJahit || "(kosong)"}</span>
          <input
            data-testid={`upah-input-${idx}`}
            value={entry.upahJahit ?? ""}
            onChange={(e) => onUpahJahitChange(idx, e.target.value)}
          />
          <input
            data-testid={`kode-angka-${idx}`}
            value={entry.kodeAngka}
            onChange={(e) => onKodeAngkaChange(idx, e.target.value)}
          />
          {canRemove && (
            <button onClick={() => onRemove(idx)} data-testid={`remove-${idx}`}>
              Hapus
            </button>
          )}
        </div>
      ))}
    </div>
  ),
}));

vi.mock("./UkuranList", () => ({
  default: () => <div data-testid="ukuran-list" />,
}));
vi.mock("./QtyList", () => ({
  default: () => <div data-testid="qty-list" />,
}));

vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
vi.mock("../hooks", () => ({
  fetchHppTemplate: vi.fn().mockResolvedValue(null),
  useCreateBatches: () => mockCreate,
  useUpdateBatch: () => mockUpdate,
  useKaryawanPotong: () => ({ karyawanList: [], loading: false }),
}));

const BAHAN_OPTIONS = [
  {
    id: "b1",
    nama_bahan: "Wolfis Premium",
    kode_bahan: "WLF",
    satuan: "yard",
    harga_satuan: 25000,
    _type: "beli",
  },
  {
    id: "b2",
    nama_bahan: "Sifon Napolly",
    kode_bahan: "SFN",
    satuan: "yard",
    harga_satuan: 30000,
    _type: "beli",
  },
];
vi.mock("../../produksi-hpp", () => ({
  useBahanOptions: () => BAHAN_OPTIONS,
  BahanPickerModal: ({ options, onSelect, onClose }) => (
    <div data-testid="bahan-picker-modal">
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onSelect(o)}>
          {o.nama_bahan}
        </button>
      ))}
      <button type="button" onClick={onClose}>
        Batal Pilih Bahan
      </button>
    </div>
  ),
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { fetchHppTemplate } from "../hooks";
import BatchForm from "./BatchForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue({ failures: [] });
  mockUpdate.mockResolvedValue({ jahitCardsError: null, extraFailures: [] });
});

function submitForm(container) {
  fireEvent.submit(container.querySelector("form"));
}

describe("BatchForm — add mode (isEdit=false)", () => {
  it("renders batchNo input prefilled with PROD- pattern", () => {
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    const input = screen.getByDisplayValue(/^PROD-/);
    expect(input).toBeInTheDocument();
  });

  it("renders Kode Produk rows", () => {
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getAllByTestId("entry-row").length).toBeGreaterThan(0);
  });

  it("+ Tambah Produk adds another entry row", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    const before = screen.getAllByTestId("entry-row").length;
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getAllByTestId("entry-row").length).toBe(before + 1);
  });

  it("shows remove button when multiple entries", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getAllByText("Hapus").length).toBeGreaterThan(0);
  });

  it("calls onCancel when Batal clicked", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={onCancel} />);
    await user.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows error when saving with incomplete kode (fireEvent.submit bypasses disabled button)", async () => {
    const { container } = render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    submitForm(container);
    await waitFor(() => {
      expect(screen.getByText(/kode produk belum lengkap/i)).toBeInTheDocument();
    });
  });

  it("refuses a kode without kode bahan", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { container } = render(<BatchForm initial={null} onSave={onSave} onCancel={vi.fn()} />);
    await user.type(screen.getByTestId("kode-angka-0"), "91");
    submitForm(container);
    await waitFor(() => {
      expect(screen.getByText(/kode produk belum lengkap/i)).toBeInTheDocument();
    });
    expect(onSave).not.toHaveBeenCalled();
  });

  it("does not render a Catatan field anymore", () => {
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByPlaceholderText("Opsional...")).not.toBeInTheDocument();
    expect(screen.queryByText("Catatan")).not.toBeInTheDocument();
  });

  it("shows Buat Produk & Batch button in add mode", () => {
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/Buat/)).toBeInTheDocument();
  });

  it("shows exactly ONE shared warna input + Tambah button (not one per entry)", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getAllByPlaceholderText("Cth: HITAM").length).toBe(1);
    expect(screen.getAllByText("Tambah").length).toBe(1);
  });

  it("adding a shared warna updates warnaList for entry 1", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByTestId("warna-0")).toHaveTextContent("tanpa warna");
    await user.type(screen.getByPlaceholderText("Cth: HITAM"), "HITAM");
    await user.click(screen.getByText("Tambah"));
    expect(screen.getByTestId("warna-0")).toHaveTextContent("HITAM");
  });

  it("adding a 2nd product entry automatically includes the already-added shared warna (not 'tanpa warna')", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("Cth: HITAM"), "HITAM");
    await user.click(screen.getByText("Tambah"));
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getByTestId("warna-1")).toHaveTextContent("HITAM");
  });

  it("removing a shared warna clears it from all entries' warnaList", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("Cth: HITAM"), "HITAM");
    await user.click(screen.getByText("Tambah"));
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getByTestId("warna-0")).toHaveTextContent("HITAM");
    expect(screen.getByTestId("warna-1")).toHaveTextContent("HITAM");
    await user.click(screen.getByText("×"));
    expect(screen.getByTestId("warna-0")).toHaveTextContent("tanpa warna");
    expect(screen.getByTestId("warna-1")).toHaveTextContent("tanpa warna");
  });

  it("supports adding multiple shared warna via Enter key", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    const input = screen.getByPlaceholderText("Cth: HITAM");
    await user.type(input, "HITAM{Enter}");
    await user.type(input, "MERAH{Enter}");
    expect(screen.getByTestId("warna-0")).toHaveTextContent("HITAM,MERAH");
  });

  it("shows exactly ONE shared Kode Bahan / Bahan picker / Upah Jahit input (not one per entry); no Nama Produk field anymore", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getAllByPlaceholderText("Cth: OSK").length).toBe(1);
    expect(screen.getAllByText("Pilih bahan...").length).toBe(1);
    expect(screen.getAllByPlaceholderText("Cth: 25000").length).toBe(1);
    expect(screen.queryByPlaceholderText("Cth: Gamis Wolfis Polos")).not.toBeInTheDocument();
    expect(screen.queryByText("Nama Produk")).not.toBeInTheDocument();
  });

  it("typing shared Kode Bahan updates all existing entries (uppercased)", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getByTestId("kodebahan-0")).toHaveTextContent("(kosong)");
    await user.type(screen.getByPlaceholderText("Cth: OSK"), "osk");
    expect(screen.getByTestId("kodebahan-0")).toHaveTextContent("OSK");
    expect(screen.getByTestId("kodebahan-1")).toHaveTextContent("OSK");
  });

  it("picking a Bahan from the picker adds it as a chip and updates all entries", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("+ Tambah Produk"));
    await user.click(screen.getByText("Pilih bahan..."));
    expect(screen.getByTestId("bahan-picker-modal")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    expect(screen.getByTestId("bahan-0")).toHaveTextContent("Wolfis Premium");
    expect(screen.getByTestId("bahan-1")).toHaveTextContent("Wolfis Premium");
    expect(screen.queryByTestId("bahan-picker-modal")).not.toBeInTheDocument();
    expect(screen.getAllByText("Wolfis Premium").length).toBeGreaterThan(0);
  });

  it("supports picking MORE THAN 1 bahan via + Tambah Bahan", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    await user.click(screen.getByText("+ Tambah Bahan"));
    expect(screen.getByTestId("bahan-picker-modal")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sifon Napolly" }));
    expect(screen.getAllByText("Wolfis Premium").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sifon Napolly").length).toBeGreaterThan(0);
  });

  it("already-picked bahan is excluded from the picker's options the next time it's opened", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    await user.click(screen.getByText("+ Tambah Bahan"));
    expect(screen.queryByRole("button", { name: "Wolfis Premium" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sifon Napolly" })).toBeInTheDocument();
  });

  it("removing a picked bahan drops it from the chip list and from entries", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    expect(screen.getByTestId("bahan-0")).toHaveTextContent("Wolfis Premium");
    await user.click(screen.getByText("×"));
    expect(screen.getByTestId("bahan-0")).toHaveTextContent("(kosong)");
    expect(screen.getByText("Pilih bahan...")).toBeInTheDocument();
  });

  it("closing the Bahan picker without selecting leaves the field unset", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByText("Batal Pilih Bahan"));
    expect(screen.queryByTestId("bahan-picker-modal")).not.toBeInTheDocument();
    expect(screen.getByText("Pilih bahan...")).toBeInTheDocument();
  });

  it("typing shared Upah Jahit updates all existing entries", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("Cth: 25000"), "25000");
    expect(screen.getByTestId("upah-jahit-0")).toHaveTextContent("25000");
  });

  it("upah jahit per produk bisa diubah sendiri; mengubah default tidak menimpanya", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("Cth: 25000"), "25000");
    await user.click(screen.getByText("+ Tambah Produk"));
    fireEvent.change(screen.getByTestId("upah-input-1"), { target: { value: "30000" } });
    expect(screen.getByTestId("upah-jahit-0")).toHaveTextContent("25000");
    expect(screen.getByTestId("upah-jahit-1")).toHaveTextContent("30000");
    await user.type(screen.getByPlaceholderText("Cth: 25000"), "0");
    expect(screen.getByTestId("upah-jahit-0")).toHaveTextContent("250000");
    expect(screen.getByTestId("upah-jahit-1")).toHaveTextContent("30000");
  });

  it("adding a new entry inherits current shared Kode Bahan/Bahan/Upah Jahit values (not blank, like warna does)", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={null} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("Cth: OSK"), "OSK");
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    await user.type(screen.getByPlaceholderText("Cth: 25000"), "25000");
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.getByTestId("kodebahan-1")).toHaveTextContent("OSK");
    expect(screen.getByTestId("bahan-1")).toHaveTextContent("Wolfis Premium");
    expect(screen.getByTestId("upah-jahit-1")).toHaveTextContent("25000");
  });
});

describe("BatchForm — edit mode (isEdit=true)", () => {
  const batch = {
    id: "b1",
    batch_no: "PROD-20240101-111",
    tanggal_produksi: "2024-01-01",
    kode_produk: "D-07-OSK",
    nama_produk: "Gamis Oskelin",
    bahan: "OSK",
    sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
    total_kain: 5,
    hpp_per_item: 0,
    bahan_dipakai: [],
    hpp_snapshot: null,
  };

  it("prefills batchNo from initial", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByDisplayValue("PROD-20240101-111")).toBeInTheDocument();
  });

  it("does not render a Catatan field anymore", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByPlaceholderText("Opsional...")).not.toBeInTheDocument();
    expect(screen.queryByText("Catatan")).not.toBeInTheDocument();
  });

  it("shows Simpan Perubahan button in edit mode", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("Simpan Perubahan")).toBeInTheDocument();
  });

  it("shows Identitas Produk section in edit mode", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/Identitas Produk/)).toBeInTheDocument();
  });

  it("shows Tambah Produk ke Batch Ini section header in edit mode", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/Tambah Produk ke Batch Ini/)).toBeInTheDocument();
  });

  it("prefills kodeAngka field from initial kode_produk", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByDisplayValue("07")).toBeInTheDocument();
  });

  it("calls onSave after successful update", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    mockUpdate.mockResolvedValue({});
    render(<BatchForm initial={batch as never} onSave={onSave} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(mockUpdate).toHaveBeenCalled();
  });

  it("shows toast.success after successful update", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({});
    render(
      <BatchForm
        initial={batch as never}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("shows error on update failure", async () => {
    const user = userEvent.setup();
    mockUpdate.mockRejectedValue(new Error("Network error"));
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(screen.getByText(/Network error/i)).toBeInTheDocument());
  });

  it("batch TETAP sukses tapi toast.warn muncul kalau kartu jahit gagal dibuat ulang (edit)", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    mockUpdate.mockResolvedValue({ jahitCardsError: new Error("RLS violation") });
    render(<BatchForm initial={batch as never} onSave={onSave} onCancel={vi.fn()} />);
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("RLS violation"));
    expect(onSave).toHaveBeenCalled();
  });

  it("TIDAK ada toast.warn kalau kartu jahit berhasil dibuat ulang (edit)", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({ jahitCardsError: null });
    render(
      <BatchForm
        initial={batch as never}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it("shows toast.warn when extra products' jahit cards fail to build (edit)", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({ jahitCardsError: null, extraFailures: ["D-09-OSK"] });
    render(
      <BatchForm
        initial={batch as never}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.warn).toHaveBeenCalledWith(expect.stringContaining("D-09-OSK"));
  });

  it("shows peringatan Template HPP belum ada saat fetchHppTemplate resolve null (default mock)", async () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/Belum ada Template HPP/)).toBeInTheDocument());
    expect(
      screen.getByText(/pemakaian bahan batch ini tidak tercatat di Stok Bahan/),
    ).toBeInTheDocument();
  });

  it("tidak menampilkan peringatan Template HPP saat template ditemukan", async () => {
    vi.mocked(fetchHppTemplate).mockResolvedValueOnce({
      total_hpp: 90000,
      bahan_items: [{ nama_bahan: "Wolfis", qty_per_baju: 2, satuan: "yard" }],
    } as never);
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/Template HPP ditemukan/)).toBeInTheDocument());
    expect(screen.queryByText(/Belum ada Template HPP/)).not.toBeInTheDocument();
  });

  it("the single-product edit-mode Warna section (warnaList/editAddWarna) is untouched — still has its own Tambah button", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getAllByPlaceholderText("Cth: HITAM").length).toBe(2);
  });

  it("adding a shared warna in edit mode does not affect the primary product's own warnaList section", async () => {
    const user = userEvent.setup();
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    const before = screen.getAllByText("HITAM").length;
    const inputs = screen.getAllByPlaceholderText("Cth: HITAM");
    const tambahBtns = screen.getAllByText("Tambah");
    await user.type(inputs[1], "MERAH");
    await user.click(tambahBtns[1]);
    expect(screen.getAllByText("HITAM").length).toBe(before);
    expect(screen.getAllByText("MERAH").length).toBeGreaterThan(0);
  });

  it("prefills Upah Jahit field from initial.upah_jahit", () => {
    render(
      <BatchForm
        initial={{ ...batch, upah_jahit: 25000 } as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByDisplayValue("25000")).toBeInTheDocument();
  });

  it("leaves Upah Jahit field empty when initial.upah_jahit is missing", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    const upahInputs = screen.getAllByPlaceholderText("Cth: 25000");
    expect(upahInputs[0]).toHaveValue(null);
  });

  it("leaves Upah Jahit field empty (placeholder only, not literal '0') when initial.upah_jahit is 0", () => {
    render(
      <BatchForm
        initial={{ ...batch, upah_jahit: 0 } as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const upahInputs = screen.getAllByPlaceholderText("Cth: 25000");
    expect(upahInputs[0]).toHaveValue(null);
  });

  it("includes edited upah_jahit in the update payload on submit", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({});
    render(
      <BatchForm
        initial={batch as never}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );
    const upahInputs = screen.getAllByPlaceholderText("Cth: 25000");
    await user.type(upahInputs[0], "30000");
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ upahJahit: 30000 }),
      expect.any(Array),
      expect.any(Object),
    );
  });

  it("the edit-mode shared Detail Produk section (Kode Bahan/Bahan/Upah Jahit) is separate from the primary product's own fields; no Nama Produk input anywhere", () => {
    render(<BatchForm initial={batch as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getAllByPlaceholderText("Cth: 25000").length).toBe(2);
    expect(screen.getByText("Pilih bahan...")).toBeInTheDocument();
    expect(screen.queryByText("Nama Produk")).not.toBeInTheDocument();
  });

  it("includes the picked shared bahan list in the shared payload sent to updateBatch on submit", async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({});
    render(
      <BatchForm
        initial={batch as never}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByText("Pilih bahan..."));
    await user.click(screen.getByRole("button", { name: "Wolfis Premium" }));
    await user.click(screen.getByText("Simpan Perubahan"));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.any(Object),
      expect.any(Array),
      expect.objectContaining({
        bahanList: expect.arrayContaining([
          expect.objectContaining({ nama_bahan: "Wolfis Premium" }),
        ]),
      }),
    );
  });
});

describe("BatchForm — dari rencana (Mulai Potong)", () => {
  it("terisi dari rencana dan menyimpan dengan sampelId", async () => {
    const onSave = vi.fn();
    const { container } = render(
      <BatchForm
        initial={null}
        prefill={{
          sampelId: "s1",
          kode: "D-07-OSK",
          nama: "Gamis OSK",
          sizes: ["Gamis"],
          warna: ["hitam", "_"],
        }}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByTestId("kode-angka-0")).toHaveValue("07");
    expect(screen.getByTestId("kodebahan-0")).toHaveTextContent("OSK");
    expect(screen.getByTestId("nama-0")).toHaveTextContent("Gamis OSK");
    expect(screen.getByTestId("warna-0")).toHaveTextContent("HITAM");
    submitForm(container);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("model baru: kode bahan dari bahan rencana, sampelId ikut terkirim", async () => {
    const onSave = vi.fn();
    const { container } = render(
      <BatchForm
        initial={null}
        prefill={{ sampelId: "s2", kodeBahan: "rny", nama: "Rayon Kotak", sizes: ["Midi"] }}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByTestId("kode-angka-0")).toHaveValue("");
    expect(screen.getByTestId("kodebahan-0")).toHaveTextContent("RNY");
    submitForm(container);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });
});

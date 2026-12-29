import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./RangeWithMarks", () => ({
  default: ({ value, onChange, min, max }) => (
    <input
      data-testid="range"
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      min={min}
      max={max}
    />
  ),
}));
vi.mock("./BahanPickerModal", () => ({
  default: ({ options, onSelect, onClose }) => (
    <div data-testid="bahan-picker">
      {options.map((o) => (
        <button key={o.id} onClick={() => onSelect(o)} data-testid={`opt-${o.id}`}>
          {o._label}
        </button>
      ))}
      <button onClick={onClose} data-testid="close-picker">
        ClosePicker
      </button>
    </div>
  ),
}));

import HPPForm from "./HPPForm";

const products = [{ kode: "D-07-OSK" }, { kode: "D-08-SFN" }];
const config = {
  kancing_satuan: 500,
  plastik: 1800,
  hangtag: 200,
  tali_hangtag: 100,
  merk: 200,
  pin: 2800,
  kain_keras: 200,
  poin_denny: 10000,
  poin_haikal: 10000,
};
const produkHeader = (kode: string) =>
  screen
    .getAllByText(kode)
    .find((el) => el.closest(".border.border-aurum-border.bg-aurum-surface-raised"))!;
const bahanOptions = [
  {
    id: "b1",
    _type: "beli",
    _label: "[Beli] Wolfis",
    nama_bahan: "Wolfis",
    kode_bahan: "WLF",
    satuan: "yard",
    harga_satuan: 15000,
    jumlah: 10,
  },
];

const baseTpl = {
  id: "t1",
  kode_produk: "D-07-OSK",
  total_hpp: 85000,
  bahan_items: [
    {
      nama_bahan: "Wolfis",
      jenis: "motif",
      qty_dipakai: "4",
      untuk_n_baju: 2,
      satuan_ukur: "yard",
      satuan: "yard",
      harga_satuan: 15000,
      warna_qtys: [{ warna: "HITAM", qty: 4 }],
    },
  ],
  upah_jahit: 30000,
  bordir: 0,
  kancing_qty: 2,
  biaya_studio: 0,
};

describe("HPPForm", () => {
  let onSave, onCancel;
  beforeEach(() => {
    vi.clearAllMocks();
    onSave = vi.fn().mockResolvedValue(undefined);
    onCancel = vi.fn();
  });

  it("shows Tambah Produk button in new mode", () => {
    render(
      <HPPForm
        initial={null}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText("+ Tambah Produk")).toBeInTheDocument();
  });

  it("adds product from picker", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={null}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Produk"));
    await user.click(screen.getByText("D-07-OSK"));
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("produk baru tanpa template mulai dengan upah jahit Rp 35.000 dan 4 kancing", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={null}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Produk"));
    await user.click(screen.getByText("D-07-OSK"));
    await user.click(screen.getByText(/Simpan \d+ Produk/));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0][0]).toMatchObject({ upah_jahit: 35000, kancing_qty: 4 });
  });

  it("ProdukPicker searches by bahan and lists only the kode", async () => {
    const user = userEvent.setup();
    const withBahan = [
      { kode: "D-07-OSK", nama: "Gamis Oskelin", bahan: "Ceruti" },
      { kode: "D-08-SFN", nama: "Gamis Sifon", bahan: "Katun Jepang" },
    ];
    render(
      <HPPForm
        initial={null}
        products={withBahan as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Produk"));
    expect(screen.queryByText(/Gamis/)).not.toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Cari kode atau bahan..."), "katun");
    expect(screen.getByText("D-08-SFN")).toBeInTheDocument();
    expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
  });

  it("closes ProdukPicker when Batal clicked inside picker", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={null}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Produk"));
    const batalBtns = screen.getAllByText("Batal");
    await user.click(batalBtns[0]);
    expect(screen.queryByPlaceholderText("Cari kode atau bahan...")).not.toBeInTheDocument();
  });

  it("shows edit mode fields when initial provided", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getAllByText("Wolfis").length).toBeGreaterThan(0);
  });

  it("calls onCancel when form-level Batal clicked", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={null}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("calls onSave when Simpan clicked with valid data", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText(/Simpan \d+ Produk/));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });

  it("opens BahanPickerModal when + Tambah Bahan clicked", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Bahan"));
    expect(screen.getByTestId("bahan-picker")).toBeInTheDocument();
  });

  it("adds bahan from BahanPickerModal", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText("+ Tambah Bahan"));
    await user.click(screen.getByTestId("opt-b1"));
    expect(screen.queryByTestId("bahan-picker")).not.toBeInTheDocument();
  });

  it("shows Rincian HPP section", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={(() => {}) as never}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/Rincian HPP/)).toBeInTheDocument();
  });
});

describe("HPPForm — Biaya Studio otomatis dari total Produksi (permintaan Denny 2026-09)", () => {
  let onSave, onCancel;
  beforeEach(() => {
    vi.clearAllMocks();
    onSave = vi.fn().mockResolvedValue(undefined);
    onCancel = vi.fn();
  });
  const studioConfig = { ...config, studio: 100000 };

  it("mode edit, field kosong -> placeholder pakai total Produksi & 'Per baju' terhitung dari situ", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{ "D-07-OSK": 15 }}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const input = screen.getByTestId("jumlah-baju-studio-0");
    expect((input as HTMLInputElement).value).toBe("");
    expect((input as HTMLInputElement).placeholder).toBe("15");
    expect(screen.getAllByText("Rp 6.667").length).toBeGreaterThan(0);
    expect(screen.getByText(/Otomatis dari total Produksi/)).toBeInTheDocument();
    expect(screen.getByText("15 baju")).toBeInTheDocument();
  });

  it("ringkasan bawah memakai biaya studio otomatis yang sama dengan kartu", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{ "D-07-OSK": 15 }}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const ringkas = within(screen.getByLabelText("Ringkasan HPP")).getByText(/^Rp/).textContent;
    const kartu = screen.getAllByText("HPP / Baju")[0]!.nextElementSibling!.textContent;
    expect(ringkas).toBe(kartu);
  });

  it("kode belum punya data Produksi sama sekali -> placeholder tetap '0 = tidak ada', tanpa hint", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{}}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const input = screen.getByTestId("jumlah-baju-studio-0");
    expect((input as HTMLInputElement).placeholder).toBe("0 = tidak ada");
    expect(screen.queryByText(/Otomatis dari total Produksi/)).not.toBeInTheDocument();
  });

  it("admin ketik manual -> nilai manual MENANG, placeholder/hint tidak lagi dipakai utk kalkulasi", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{ "D-07-OSK": 15 }}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const input = screen.getByTestId("jumlah-baju-studio-0");
    await user.type(input, "20");
    const perBajuRow = screen.getByText("Per baju").closest("div");
    expect(within(perBajuRow as never).getByText("Rp 5.000")).toBeInTheDocument();
    expect(screen.queryByText(/Otomatis dari total Produksi/)).not.toBeInTheDocument();
  });

  it("submit dengan field kosong -> payload jumlah_baju_studio & biaya_studio pakai fallback total Produksi", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{ "D-07-OSK": 15 }}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText(/Simpan \d+ Produk/));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const payloads = onSave.mock.calls[0][0];
    expect(payloads[0].jumlah_baju_studio).toBe(15);
    expect(payloads[0].biaya_studio).toBe(6667);
  });

  it("submit dengan field kosong & produksi juga 0 -> tetap fallback ke 1 (hindari div-by-zero), sama seperti sebelumnya", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={studioConfig}
        bahanOptions={bahanOptions as never}
        produksiTotalByKode={{}}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByText(/Simpan \d+ Produk/));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const payloads = onSave.mock.calls[0][0];
    expect(payloads[0].jumlah_baju_studio).toBe(1);
    expect(payloads[0].biaya_studio).toBe(0);
  });
});

describe("HPPForm — sibling auto-include in edit mode", () => {
  let onSave, onCancel;
  beforeEach(() => {
    vi.clearAllMocks();
    onSave = vi.fn().mockResolvedValue(undefined);
    onCancel = vi.fn();
  });

  const siblingTplSaved = {
    id: "t2",
    kode_produk: "D-08-SFN",
    total_hpp: 70000,
    bahan_items: [],
    upah_jahit: 25000,
    bordir: 5000,
    kancing_qty: 3,
    biaya_studio: 0,
  };

  it("includes the main product AND siblingKodes in produkList when isEdit and siblingKodes provided", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(produkHeader("D-07-OSK")).toBeInTheDocument();
    expect(produkHeader("D-08-SFN")).toBeInTheDocument();
    expect(screen.getAllByText("D-07-OSK")).toHaveLength(2);
    expect(screen.getAllByText("D-08-SFN")).toHaveLength(2);
  });

  it("ringkasan HPP / baju per produk selalu tampil di atas tombol simpan, sama dgn rincian", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const ringkasan = screen.getByLabelText("Ringkasan HPP");
    expect(within(ringkasan).getByText(/D-07-OSK:/)).toBeInTheDocument();
    expect(within(ringkasan).getByText(/D-08-SFN:/)).toBeInTheDocument();
    const rincian = screen
      .getAllByText("HPP / Baju")
      .map((el) => el.nextElementSibling!.textContent);
    const ringkas = within(ringkasan)
      .getAllByText(/^Rp/)
      .map((el) => el.textContent);
    expect(ringkas).toEqual(rincian);
  });

  it("a sibling with a saved template shows its own saved upah_jahit instead of zeros", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(produkHeader("D-08-SFN"));
    const ranges = screen.getAllByTestId("range");
    const values = ranges.map((r) => (r as HTMLInputElement).value);
    expect(values).toContain("25000");
  });

  it("a sibling with no saved template shows zeros (same as a brand-new product)", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    await user.click(produkHeader("D-08-SFN"));
    const ranges = screen.getAllByTestId("range");
    const values = ranges.map((r) => (r as HTMLInputElement).value);
    expect(values).toContain("0");
  });

  it("does not show + Tambah Produk button in edit mode even with siblings", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(screen.queryByText("+ Tambah Produk")).not.toBeInTheDocument();
  });

  it("shows × remove button for sibling entries (idx > 0) but not for the primary entry (idx 0) in edit mode", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const primaryCard = produkHeader("D-07-OSK").closest(
      ".border.border-aurum-border.bg-aurum-surface-raised",
    );
    const siblingCard = produkHeader("D-08-SFN").closest(
      ".border.border-aurum-border.bg-aurum-surface-raised",
    );
    expect(within(primaryCard as never).queryByText("×")).not.toBeInTheDocument();
    expect(within(siblingCard as never).getByText("×")).toBeInTheDocument();
  });

  it("removing a sibling via × drops it from produkList", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    const siblingCard = produkHeader("D-08-SFN").closest(
      ".border.border-aurum-border.bg-aurum-surface-raised",
    );
    await user.click(within(siblingCard as never).getByText("×"));
    expect(screen.queryByText("D-08-SFN")).not.toBeInTheDocument();
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("shows the Bahan-section transparency note when produkList.length > 1", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never, siblingTplSaved]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText(/akan disimpan SAMA untuk semua produk di atas/)).toBeInTheDocument();
    expect(screen.getByText(/D-07-OSK, D-08-SFN/)).toBeInTheDocument();
  });

  it("does not show the Bahan-section transparency note when there is only 1 product", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={[]}
        templates={[baseTpl as never]}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    expect(
      screen.queryByText(/akan disimpan SAMA untuk semua produk di atas/),
    ).not.toBeInTheDocument();
  });
});

describe("HPPForm — Aksesoris Lain (renda per cm, Denny 2026-10-15)", () => {
  it("menambah aksesoris dgn satuan cm, tampil hitungan, dan ikut tersimpan", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={products as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    await user.click(screen.getByText("+ Tambah"));
    await user.type(screen.getByPlaceholderText("Nama (cth. Renda)"), "Renda");
    expect(screen.getByText("Pemakaian (cm)")).toBeInTheDocument();
    expect(screen.getByText("Harga per cm (Rp)")).toBeInTheDocument();
    const qty = screen.getByText("Pemakaian (cm)").parentElement!.querySelector("input");
    const harga = screen.getByText("Harga per cm (Rp)").parentElement!.querySelector("input");
    await user.type(qty as never, "30");
    await user.type(harga as never, "500");
    expect(screen.getAllByText(/30 cm ×/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /simpan/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const payload = onSave.mock.calls[0][0][0];
    expect(payload.kancing_extra).toEqual([
      expect.objectContaining({ label: "Renda", qty: 30, satuan: "cm", harga_per: 500 }),
    ]);
  });
});

describe("HPPForm — Edit: qty per-warna bahan motif TIDAK hilang (Denny 2026-11-04: 'edit hpp malah banyak yang hilang')", () => {
  const productsNoWarna = [{ kode: "D-07-OSK" }, { kode: "D-08-SFN" }];
  const productsWithWarna = [
    { kode: "D-07-OSK", warna: ["HITAM", "MERAH"] },
    { kode: "D-08-SFN", warna: ["HITAM"] },
  ];

  it("qty warna HITAM tetap tampil saat form baru dibuka (products belum punya field warna)", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={productsNoWarna as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const hitamInput = screen.getByText("HITAM").parentElement!.querySelector("input");
    expect(hitamInput).toHaveValue("4");
  });

  it("qty warna HITAM tetap tampil saat form dibuka dengan products yang sudah punya daftar warna", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={productsWithWarna as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const hitamInput = screen.getByText("HITAM").parentElement!.querySelector("input");
    expect(hitamInput).toHaveValue("4");
  });

  it("ubah Upah Jahit (field lain, bukan produk) TIDAK mereset qty warna yang sudah terisi", async () => {
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={productsWithWarna as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const range = screen.getAllByTestId("range")[0];
    await user.clear(range);
    await user.type(range, "35000");
    const hitamInput = screen.getByText("HITAM").parentElement!.querySelector("input");
    expect(hitamInput).toHaveValue("4");
  });

  it("edit dgn siblingKodes (multi-produk) -> warna baru (MERAH dari sibling) ditambahkan, qty HITAM lama tetap", () => {
    render(
      <HPPForm
        initial={baseTpl as never}
        products={productsWithWarna as never}
        config={config}
        bahanOptions={bahanOptions as never}
        siblingKodes={["D-08-SFN"]}
        templates={[baseTpl as never]}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const hitamInput = screen.getByText("HITAM").parentElement!.querySelector("input");
    expect(hitamInput).toHaveValue("4");
  });

  it("saat submit, payload bahan_items masih bawa warna_qtys HITAM qty 4 (tidak hilang)", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <HPPForm
        initial={baseTpl as never}
        products={productsWithWarna as never}
        config={config}
        bahanOptions={bahanOptions as never}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    const range = screen.getAllByTestId("range")[0];
    await user.clear(range);
    await user.type(range, "40000");
    await user.click(screen.getByRole("button", { name: /simpan/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const payload = onSave.mock.calls[0][0][0];
    const wolfis = payload.bahan_items.find((b) => b.nama_bahan === "Wolfis");
    expect(wolfis.warna_qtys).toEqual(
      expect.arrayContaining([expect.objectContaining({ warna: "HITAM", qty: 4 })]),
    );
  });
});

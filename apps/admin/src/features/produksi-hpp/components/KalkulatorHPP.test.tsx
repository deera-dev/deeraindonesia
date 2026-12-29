import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import KalkulatorHPP from "./KalkulatorHPP";

const config = {
  jahit_gamis: 45000,
  jahit_midi: 35000,
  kancing_satuan: 500,
  plastik: 1800,
  hangtag: 200,
  tali_hangtag: 100,
  merk: 200,
  pin: 2800,
  kain_keras: 200,
  poin_denny: 5000,
  poin_haikal: 5000,
};

const templates = [
  {
    kancing_qty: 4,
    biaya_studio: 0,
    bahan_items: [
      { jenis: "motif", satuan: "yard", qty_per_baju: 1.5, harga_satuan: 40000 },
      { jenis: "tambahan", satuan: "yard", qty_per_baju: 1, harga_satuan: 20000 },
    ],
  },
  {
    kancing_qty: 4,
    biaya_studio: 0,
    bahan_items: [{ jenis: "motif", satuan: "yard", qty_per_baju: 2.5, harga_satuan: 30000 }],
  },
];

function setup(props = {}) {
  render(<KalkulatorHPP config={config} templates={templates as never} {...props} />);
}
/** The bar that stays on screen. */
const hasil = () => within(screen.getByTestId("kalkulator-hasil"));
const hitungan = () => within(screen.getByRole("region", { name: "Hitungannya" }));

describe("KalkulatorHPP — harga maksimal bahan, multi bahan (Denny 2026-10-08)", () => {
  it("default 2 baris bahan: Motif (dicari) dan Polos (harga rata-rata template)", () => {
    setup();
    expect(screen.getAllByTestId("kalkulator-bahan-row")).toHaveLength(2);
    expect(screen.getByDisplayValue("20.000")).toBeInTheDocument();
    expect(screen.getByText("Harganya dicari")).toBeInTheDocument();
  });

  it("tanpa target belum menampilkan hasil", () => {
    setup();
    expect(hasil().getByText("Isi targetnya dulu")).toBeInTheDocument();
    expect(hasil().queryByText(/Rp/)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Hitungannya" })).not.toBeInTheDocument();
  });

  it("mode HPP target: sisa setelah biaya tetap & polos dibagi pemakaian motif", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "182300");
    expect(hasil().getByText(/Rp 50\.000/)).toBeInTheDocument();
    expect(hitungan().getByText("− Rp 20.000")).toBeInTheDocument();
  });

  it("mode harga jual memakai margin", async () => {
    setup();
    await userEvent.type(screen.getByLabelText("Harga jual per baju"), "303833");
    expect(hasil().getByText(/Rp 50\.000/)).toBeInTheDocument();
  });

  it("harga bahan lain bisa diubah manual", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "182300");
    const polos = screen.getByDisplayValue("20.000");
    await userEvent.clear(polos);
    await userEvent.type(polos, "40000");
    expect(hasil().getByText("Rp 40.000 per yard")).toBeInTheDocument();
  });

  it("tambah bahan ke-3 dan hapus bahan", async () => {
    setup();
    await userEvent.click(screen.getByText("+ Bahan"));
    expect(screen.getAllByTestId("kalkulator-bahan-row")).toHaveLength(3);
    await userEvent.click(screen.getAllByLabelText("Hapus bahan")[2]);
    expect(screen.getAllByTestId("kalkulator-bahan-row")).toHaveLength(2);
  });

  it("tanpa bahan yang dicari -> mode Cek Target", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "182300");
    await userEvent.click(screen.getAllByRole("button", { name: "Cari harga maksimal" })[0]);
    expect(hasil().getByText("Sisa dari target")).toBeInTheDocument();
    expect(hasil().getByText("Rp 30.000 per baju")).toBeInTheDocument();
  });

  it("biaya tetap + bahan lain melebihi target: peringatan", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "70000");
    expect(screen.getByText(/udah lebih dari target/)).toBeInTheDocument();
  });

  it("model Midi memakai upah jahit Midi (batas bahan naik Rp5.000/yard untuk 2 yard)", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "182300");
    await userEvent.click(screen.getByText("Midi"));
    expect(hasil().getByText(/Rp 55\.000/)).toBeInTheDocument();
  });

  it("ganti jenis baris mengembalikan default rata-rata jenis itu; keterangan sumber tampil", async () => {
    setup();
    expect(screen.getByText(/Rata-rata 2 bahan motif: 2 yard/)).toBeInTheDocument();
    await userEvent.click(screen.getAllByText("Polos")[0]);
    expect(screen.getAllByText(/Rata-rata 1 bahan polos: 1 yard/).length).toBeGreaterThan(0);
  });

  it("menjelaskan bahwa rata-rata otomatis mengikuti template", () => {
    setup();
    expect(screen.getByText(/ikut berubah kalau ada HPP baru/)).toBeInTheDocument();
  });

  it("rincian biaya tetap memuat Poin Denny dan Poin Haikal", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "HPP" }));
    await userEvent.type(screen.getByLabelText("HPP paling tinggi per baju"), "182300");
    await userEvent.click(screen.getByText("Isi biaya tetap"));
    expect(screen.getByText("Poin Denny")).toBeInTheDocument();
    expect(screen.getByText("Poin Haikal")).toBeInTheDocument();
  });

  it("tanpa data template: petunjuk isi manual", () => {
    setup({ templates: [] });
    expect(screen.getAllByText(/Belum ada data/).length).toBeGreaterThan(0);
  });

  it("Ulang dari awal mengembalikan 2 baris default dan mengosongkan target", async () => {
    setup();
    await userEvent.click(screen.getByText("+ Bahan"));
    await userEvent.type(screen.getByLabelText("Harga jual per baju"), "300000");
    await userEvent.click(screen.getByRole("button", { name: "Ulang dari awal" }));
    expect(screen.getAllByTestId("kalkulator-bahan-row")).toHaveLength(2);
    expect(screen.getByLabelText("Harga jual per baju")).toHaveValue("");
  });
});

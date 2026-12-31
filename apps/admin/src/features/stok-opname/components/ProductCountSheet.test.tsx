import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProductCountSheet from "./ProductCountSheet";

const product = { kode: "K" };
const rows = [
  { id: "a", kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 },
  { id: "b", kode: "K", size: "Midi", warna: "MERAH", gudang: 1, cideng: 0, tegalgubug: 0 },
];

function setup(extra = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <ProductCountSheet
      product={product as never}
      rows={rows}
      loc="gudang"
      onSubmit={onSubmit}
      onClose={onClose}
      {...extra}
    />,
  );
  return { onSubmit, onClose };
}

describe("ProductCountSheet", () => {
  it("isi lalu langsung simpan, tanpa langkah Periksa, mengirim perubahan lokasi terpilih", async () => {
    const { onSubmit } = setup();
    expect(screen.queryByText("Periksa")).toBeNull();
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "5" },
    });
    expect(screen.getByText(/\+3 pcs/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        changed: { a: { gudang: 5 } },
        selisih: 3,
        checked: [],
        next: false,
      }),
    );
  });

  it("perbandingan dengan buku potongan langsung tampil saat ada perubahan", () => {
    const buku = { rows: {}, sizes: {}, kodes: { K: { expected: 6, sold: 0, seharusnya: 6 } } };
    setup({ buku });
    expect(screen.queryByTestId("buku-compare")).toBeNull();
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "5" },
    });
    expect(screen.getByTestId("buku-compare")).toHaveTextContent(/Cocok dengan buku potongan/);
  });

  it("tanpa perubahan: tetap bisa disimpan (tandai sudah dihitung)", async () => {
    const { onSubmit } = setup();
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ changed: {}, selisih: 0, checked: [], next: false }),
    );
  });

  it("Simpan & Lanjut hanya ada kalau ada produk berikutnya", async () => {
    const { onSubmit } = setup({ hasNext: true });
    fireEvent.click(screen.getByText("Simpan & Lanjut"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ next: true })),
    );
  });

  it("tombol Simpan nonaktif kalau jumlah warna melebihi total", () => {
    setup({ hasNext: true });
    fireEvent.click(screen.getByText("Isi total saja"));
    fireEvent.change(screen.getByLabelText("Jumlah Total dihitung Midi"), {
      target: { value: "1" },
    });
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Simpan & Lanjut" })).toBeDisabled();
  });

  it("menutup saat ada isian meminta konfirmasi (bukan window.confirm)", () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("isian belum disimpan → konfirmasi Tutup tanpa simpan", () => {
    const { onClose } = setup();
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("belum disimpan");
    fireEvent.click(screen.getByText("Tutup tanpa simpan"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Enter pindah ke kolom berikutnya", () => {
    setup();
    fireEvent.click(screen.getByText("Isi total saja"));
    const total = screen.getByLabelText("Jumlah Total dihitung Midi");
    const first = screen.getByLabelText("Jumlah HITAM, ukuran Midi");
    total.focus();
    fireEvent.keyDown(total, { key: "Enter" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "Enter" });
    expect(document.activeElement).toBe(screen.getByLabelText("Jumlah MERAH, ukuran Midi"));
  });

  it("tombol − dan + mengubah angka per warna", () => {
    setup();
    const input = screen.getByLabelText("Jumlah HITAM, ukuran Midi");
    fireEvent.change(input, { target: { value: "5" } });
    fireEvent.click(screen.getByLabelText("Tambah HITAM, ukuran Midi"));
    expect(input).toHaveValue("6");
    fireEvent.click(screen.getByLabelText("Kurangi HITAM, ukuran Midi"));
    fireEvent.click(screen.getByLabelText("Kurangi HITAM, ukuran Midi"));
    expect(input).toHaveValue("4");
  });

  it("tombol + pada kolom kosong mulai dari stok sekarang", () => {
    setup();
    const input = screen.getByLabelText("Jumlah HITAM, ukuran Midi");
    expect(input).toHaveValue("");
    fireEvent.click(screen.getByLabelText("Tambah HITAM, ukuran Midi"));
    expect(Number((input as HTMLInputElement).value)).toBeGreaterThanOrEqual(1);
  });

  it("produk tanpa foto: tertulis belum ada foto", () => {
    setup();
    expect(screen.getByText("Belum ada foto")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lihat foto K" })).toBeNull();
  });

  it("foto kecil di judul, foto penuh lewat Lihat foto", () => {
    render(
      <ProductCountSheet
        product={{ ...product, image: "https://res.cloudinary.com/demo/image/upload/foo.jpg" }}
        rows={rows}
        loc="gudang"
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog").querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("foo.jpg"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Lihat foto K" }));
    expect(screen.getByAltText("Foto")).toHaveAttribute("src", expect.stringContaining("w_1400"));
  });

  it("Modal Aurum: Tutup tanpa perubahan langsung menutup", () => {
    const { onClose } = setup();
    expect(screen.getByRole("dialog", { name: "K" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("Modal Aurum: Tutup saat ada hitungan belum disimpan menampilkan peringatan dulu", () => {
    const { onClose } = setup();
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("belum disimpan");
    fireEvent.click(screen.getByText("Tutup tanpa simpan"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("ProductCountSheet: new production nobody checked yet", () => {
  const unchecked = { a: 2 };
  const count = (n: string) =>
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), { target: { value: n } });
  const HITAM = { kode: "K", size: "Midi", warna: "HITAM" };

  it("shows how much, and saving without a change settles it", async () => {
    const { onSubmit } = setup({ unchecked });
    expect(screen.getByText(/catatan 2, 2 belum dicek/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        changed: {},
        selisih: 0,
        checked: [HITAM],
        next: false,
      }),
    );
  });

  it("asks about missing pieces before it can be saved", async () => {
    const { onSubmit } = setup({ unchecked });
    count("0");
    expect(screen.getByText("2 pcs produksi baru belum ada di rak. Masih dijahit?")).toBeVisible();
    expect(screen.getByText("Simpan").closest("button")).toBeDisabled();
    fireEvent.click(screen.getByText("Memang kurang"));
    expect(screen.queryByTestId("pending-Midi")).toBeNull();
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        changed: { a: { gudang: 0 } },
        selisih: -2,
        checked: [HITAM],
        next: false,
      }),
    );
  });

  it("keeps pieces that are still being sewn on record, unchecked", async () => {
    const { onSubmit } = setup({ unchecked });
    count("1");
    fireEvent.click(screen.getByText("Masih dijahit"));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        changed: {},
        selisih: 0,
        checked: [],
        next: false,
      }),
    );
  });
});

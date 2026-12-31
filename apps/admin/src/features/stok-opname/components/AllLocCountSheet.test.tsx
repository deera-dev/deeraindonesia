import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AllLocCountSheet from "./AllLocCountSheet";

const rows = [
  { id: "r1", kode: "D-1", size: "Midi", warna: "KREM", gudang: 20, cideng: 2, tegalgubug: 2 },
];
const product = { kode: "D-1" };

describe("AllLocCountSheet", () => {
  it("simpan mengirim hanya lokasi yang berubah", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onCheck = vi.fn().mockResolvedValue({ over: [] });
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rows}
        onClose={() => {}}
        onSubmit={onSubmit}
        onCheck={onCheck}
      />,
    );
    expect(screen.getByText("Simpan")).toBeDisabled();
    fireEvent.change(screen.getByLabelText("KREM, Midi, Cideng"), { target: { value: "5" } });
    expect(screen.getByTestId("all-summary").textContent).toContain("Cideng +3");
    // BUG FIX (November 2026) — tombol Simpan ditahan ("Memeriksa…") sampai
    // hasil cek server utk perubahan TERBARU ini benar2 kembali, supaya
    // tidak bisa diklik dgn status "over" yang basi dari ketikan sebelumnya.
    await waitFor(() => expect(screen.getByText("Simpan")).not.toBeDisabled());
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ changed: { r1: { cideng: 5 } }, checked: [] }),
    );
  });
});

describe("AllLocCountSheet - cegah race condition (November 2026)", () => {
  it("tombol Simpan 'Memeriksa…' & disabled selagi menunggu hasil cek server utk perubahan terbaru", async () => {
    let resolveCheck;
    const onCheck = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveCheck = resolve;
        }),
    );
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rows}
        onClose={() => {}}
        onSubmit={vi.fn()}
        onCheck={onCheck as never}
      />,
    );

    fireEvent.change(screen.getByLabelText("KREM, Midi, Cideng"), { target: { value: "5" } });

    expect(screen.getByText("Memeriksa…")).toBeDisabled();

    resolveCheck({ over: [] });
    await waitFor(() => expect(screen.getByText("Simpan")).not.toBeDisabled());
  });
});

describe("AllLocCountSheet peringatan melebihi produksi (TIDAK blokir)", () => {
  it("stok naik melebihi produksi -> tampil peringatan, Simpan TETAP bisa diklik & tersimpan", async () => {
    const onCheck = vi.fn().mockResolvedValue({
      over: [{ size: "Midi", produced: 5, sold: 2, total_after: 9, excess: 6 }],
    });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rows}
        onClose={() => {}}
        onSubmit={onSubmit}
        onCheck={onCheck}
      />,
    );
    fireEvent.change(screen.getByLabelText("KREM, Midi, Cideng"), { target: { value: "5" } });
    await waitFor(() => expect(screen.getByTestId("all-blocked")).toBeInTheDocument());
    expect(screen.getByText("Simpan")).not.toBeDisabled();
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ changed: { r1: { cideng: 5 } }, checked: [] }),
    );
  });
});

describe("AllLocCountSheet foto produk", () => {
  it("menampilkan placeholder kalau produk tidak ada foto", () => {
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rows}
        onClose={() => {}}
        onSubmit={vi.fn()}
        onCheck={vi.fn()}
      />,
    );
    expect(screen.queryByRole("img", { name: "D-1" })).not.toBeInTheDocument();
    expect(screen.getByText("Belum ada foto")).toBeInTheDocument();
  });

  it("menampilkan foto produk via cldUrl kalau product.image ada", () => {
    render(
      <AllLocCountSheet
        product={{ ...product, image: "https://res.cloudinary.com/demo/image/upload/foo.jpg" }}
        rows={rows}
        onClose={() => {}}
        onSubmit={vi.fn()}
        onCheck={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog").querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("res.cloudinary.com"),
    );
  });
});

// Ngorder = kolom ke-4, sejajar GD/CD/TG — laporan jarak jauh (telepon/WA)
// bisa juga menyebutkan angka ngorder.
describe("AllLocCountSheet — kolom Ngorder", () => {
  it("kolom Ngorder ikut tampil & bisa diisi, ikut terkirim saat Simpan", async () => {
    const rowsWithNgorder = [{ ...rows[0], ngorder: 1 }];
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onCheck = vi.fn().mockResolvedValue({ over: [] });
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rowsWithNgorder}
        onClose={() => {}}
        onSubmit={onSubmit}
        onCheck={onCheck}
      />,
    );
    expect(screen.getByText("Ngorder")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("KREM, Midi, Ngorder"), { target: { value: "3" } });
    await waitFor(() => expect(screen.getByText("Simpan")).not.toBeDisabled());
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ changed: { r1: { ngorder: 3 } }, checked: [] }),
    );
  });

  it("Modal Aurum: judul kode produk dan Tutup memanggil onClose", () => {
    const onClose = vi.fn();
    render(
      <AllLocCountSheet
        product={product as never}
        rows={rows}
        onClose={onClose}
        onSubmit={vi.fn()}
        onCheck={vi.fn().mockResolvedValue({ over: [] })}
      />,
    );
    expect(screen.getByRole("dialog", { name: "D-1" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});

it("a remote report lower than the record asks about new production", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <AllLocCountSheet
      product={product as never}
      rows={rows}
      unchecked={{ r1: 8 }}
      onClose={() => {}}
      onSubmit={onSubmit}
    />,
  );
  fireEvent.change(screen.getByLabelText("KREM, Midi, Gudang"), { target: { value: "10" } });
  await waitFor(() => expect(screen.getByText(/8 pcs produksi baru/)).toBeInTheDocument());
  expect(screen.getByText("Simpan").closest("button")).toBeDisabled();
  fireEvent.click(screen.getByText("Masih dijahit"));
  fireEvent.click(screen.getByText("Simpan"));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith({ changed: { r1: { gudang: 18 } }, checked: [] }),
  );
  fireEvent.click(screen.getByText("Memang kurang"));
  await waitFor(() => expect(screen.getByText("Simpan").closest("button")).toBeEnabled());
  fireEvent.click(screen.getByText("Simpan"));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenLastCalledWith({
      changed: { r1: { gudang: 10 } },
      checked: [{ kode: "D-1", size: "Midi", warna: "KREM" }],
    }),
  );
});
